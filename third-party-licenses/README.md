# License texts for third-party components without their own license file

Some packages that end up in the app ship no license text in their npm package or crate, and some data in the
bundle comes from other projects. The texts here come from the original sources and are included in `LICENSES.txt`
(the app's license page and the installer) by `scripts/license-plugin.ts`. If a new package or data file has no
text, the build stops.

| File | Applies to | Source |
|---|---|---|
| `onnxruntime-LICENSE.txt` | onnxruntime-web, onnxruntime-common (MIT, Microsoft) | `onnxruntime/LICENSE` from the PyPI package onnxruntime 1.31.0 (unchanged in 1.31.1) |
| `onnxruntime-ThirdPartyNotices.txt` | onnxruntime-web (third-party code in the WASM files) | `onnxruntime/ThirdPartyNotices.txt` from the PyPI package onnxruntime 1.31.0 (unchanged in 1.31.1) |
| `webview2-rs-LICENSE.txt` | webview2-com, webview2-com-macros, webview2-com-sys (MIT) | https://github.com/wravery/webview2-rs/blob/main/LICENSE |
| `webview2-sdk-LICENSE.txt` | WebView2LoaderStatic.lib, statically linked via webview2-com-sys (BSD-style, Microsoft) | License of the NuGet package Microsoft.Web.WebView2 1.0.3650.58 |
| `alloc-no-stdlib-LICENSE.txt` | alloc-stdlib (BSD-3-Clause, Dropbox) | https://github.com/dropbox/rust-alloc-no-stdlib/blob/master/LICENSE |
| `MPL-2.0.txt` | selectors (MPL-2.0, Servo) | https://www.mozilla.org/MPL/2.0/ |
| `misaki-LICENSE.txt` | Pronunciation subset lexicon `src/core/audio/lexicon-subset.tsv`, extracted from the misaki lexicons (Apache-2.0, hexgrad) | `LICENSE` from https://github.com/hexgrad/misaki at commit fba1236595f2d2bf21d414ba6e57d25256afada3 |

The mapping is `EXTRA_TEXTS` (npm packages, crates) and `BUNDLED_DATA` (data files in the bundle) in
`scripts/license-plugin.ts`.
