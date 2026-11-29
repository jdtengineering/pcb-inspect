# PCB Inspect

[Read the HTML guide](README.html) · [AR setup](ARSETUP.html) · [Board data format](DATAFORMAT.html) · [Changelog](docs/CHANGELOG.html)

PCB Inspect overlays selectable KiCad components, pads and nets on a live camera image. The camera tracks a reference image of each side of the board. The BOM and copper views also work on their own.

JDT Engineering maintains this MIT-licensed fork of [InteractiveHtmlBom](https://github.com/openscopeproject/InteractiveHtmlBom). Its camera viewer comes from [Arthur Zheng's AR contribution](https://github.com/openscopeproject/InteractiveHtmlBom/pull/513). The JDT generator renders both sides and compiles both tracking targets from one board file. pcb-brain can use the same file-to-file interface.

## Generate an inspection page

Install KiCad 10 with its Python bindings and board models, Node.js 22 or later, and uv. On Windows, run the following from the repository root in PowerShell. The virtual environment uses the Python interpreter bundled with KiCad so the generator can read boards through pcbnew.

~~~
$env:Path = "C:\Program Files\KiCad\10.0\bin;$env:Path"
uv venv --python "C:\Program Files\KiCad\10.0\bin\python.exe" --system-site-packages .venv
. .\.venv\Scripts\Activate.ps1
npm.cmd ci --prefix tools/inspect
node tools/inspect/node_modules/playwright-core/cli.js install chromium
node tools/inspect/build.mjs path/to/board.kicad_pcb out/inspection.html
~~~

On Linux, activate a venv with access to your installed KiCad Python bindings and put kicad-cli on PATH. The Node commands are the same. Windows with KiCad 10 is the tested configuration.

The generator uses headless Chromium and requires network access to retrieve three pinned MindAR compiler modules. Their SHA-256 digests are checked before execution. Board rendering and target compilation run locally. The output embeds the board geometry, BOM and both tracking targets, so share it only with people who should have the design.

## At the bench

Serve only the output folder. From the activated environment run the following, then open [the local inspection page](http://127.0.0.1:8000/inspection.html).

~~~
python -m http.server 8000 --bind 127.0.0.1 --directory out
~~~

Select **Netlist**, filter by a signal name, and select its row to highlight the copper. Select **AR** and grant camera access. Aim at the top side until the status reads **Locked**. Use **B** when inspecting the underside. Return to the side-by-side layout to close the camera view.

The AR viewer downloads A-Frame and MindAR at runtime and requires localhost or HTTPS. For a tablet, use an HTTPS host accessible to the device. Plain HTTP on a LAN address does not enable the camera.

## Tracking limits

Alignment depends on how closely the manufactured assembly matches the reference. Missing 3D models, shiny surfaces, overhanging connectors and featureless solder mask can all shift or prevent registration. Confirm alignment on recognizable pads before relying on the highlight. See [AR setup](ARSETUP.html) for custom reference images.

The first integration check used a KiCad 10 board from pcb-brain, headless Chromium with tablet touch emulation and a synthetic camera feed of its render. Bench accuracy and physical iPad camera behavior still need measurement.

## Development

Run the native regression suite from the activated KiCad environment with INTERACTIVE_HTML_BOM_NO_DISPLAY and INTERACTIVE_HTML_BOM_CLI_MODE both set to 1.

~~~
python -m unittest discover -s tests
node tools/inspect/docs.mjs
node tools/inspect/docs.mjs --check
~~~

[InteractiveHtmlBom user manual](https://github.com/openscopeproject/InteractiveHtmlBom/wiki) · [Upstream installation](https://github.com/openscopeproject/InteractiveHtmlBom/wiki/Installation) · [License](LICENSE)

Upstream credits include Split.js, PEP.js, lz-string, KiBom and svgpathtools. The JDT Engineering logo identifies the maintainer and remains its trademark.
