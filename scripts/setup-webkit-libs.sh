#!/usr/bin/env bash
# Playwright's WebKit on a Linux that is not Ubuntu or Debian (Manjaro, Arch, Fedora).
#
# Playwright builds WebKit for Ubuntu 24.04. It needs three libraries at versions other
# distributions no longer ship (ICU 74, libxml2 2.9, libjxl 0.8). This script downloads
# the Ubuntu and Debian packages, checks them, unpacks them into
# ~/.cache/lcards-webkit-libs and links them into the sys/lib folder WebKit's own
# launcher searches. Nothing is installed system-wide and no root is needed.
#
# Run it once after `npx playwright install webkit`, and again when Playwright updates
# WebKit (a new ~/.cache/ms-playwright/webkit-* folder). Ubuntu, Debian and CI don't
# need it: `npx playwright install --with-deps webkit` does the job there.
set -euo pipefail

LIBS="${HOME}/.cache/lcards-webkit-libs"
PW="${PLAYWRIGHT_BROWSERS_PATH:-${HOME}/.cache/ms-playwright}"

# url sha256
PACKAGES=(
  "http://archive.ubuntu.com/ubuntu/pool/main/i/icu/libicu74_74.2-1ubuntu3_amd64.deb d29c97a21a3e3254731cfac186e4d4e611e5e67d2c9a0430f6acfbd9acaefa2e"
  "http://archive.ubuntu.com/ubuntu/pool/main/libx/libxml2/libxml2_2.9.14+dfsg-1.3ubuntu3_amd64.deb 8c4efd7abe155df3cf0f9b64d659f2d866215785f8e8c44234fbb341d58cc967"
  "https://snapshot.debian.org/file/c1c988354228bd71045461af25b6442d1d758484 d56af3ce9f09128002b487aae25d7a1d2641cf0cd66448cf02920253eb15db78"
)

shopt -s nullglob
bundles=("${PW}"/webkit-*/minibrowser-*/sys/lib)
if [ ${#bundles[@]} -eq 0 ]; then
  echo "No Playwright WebKit under ${PW}. Run: npx playwright install webkit" >&2
  exit 1
fi

mkdir -p "${LIBS}/lib"
work="$(mktemp -d)"
trap 'rm -rf "${work}"' EXIT

n=0
for entry in "${PACKAGES[@]}"; do
  read -r url sum <<<"${entry}"
  n=$((n + 1))
  deb="${work}/${n}.deb"
  echo "Downloading ${url}"
  curl -sfL -o "${deb}" "${url}"
  echo "${sum}  ${deb}" | sha256sum -c --quiet -
  mkdir "${work}/${n}"
  (cd "${work}/${n}" && ar x "${deb}" && tar xf data.tar.*)
  cp -a "${work}/${n}"/usr/lib/x86_64-linux-gnu/*.so* "${LIBS}/lib/"
done

for dir in "${bundles[@]}"; do
  ln -sf "${LIBS}"/lib/*.so* "${dir}/"
  echo "Linked into ${dir}"
done
echo "Done. Run: npm run test:webkit"
