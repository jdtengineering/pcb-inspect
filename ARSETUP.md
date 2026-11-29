# Camera tracking setup

[Inspection guide](README.html)

The automatic generator creates one MindAR target for each side from orthographic KiCad renders. If the physical board differs substantially from the render, supply your own targets using the upstream plugin settings or CLI.

1. Capture each side square-on. Crop to the board outlines and keep the same orientation as the corresponding KiCad top or bottom render. Include distinctive component markings. Extra background shifts the position and scale of the overlay.
2. Compile each image separately with the [MindAR target compiler](https://hiukim.github.io/mind-ar-js-doc/tools/compile/). Save the outputs as front.mind and back.mind. For confidential designs use a locally hosted compiler.
3. From the activated KiCad Python environment, generate the board page using the following command. Use an absolute destination when the output folder should be independent of the board location.

~~~
python InteractiveHtmlBom/generate_interactive_bom.py board.kicad_pcb --no-browser --include-tracks --include-nets --enable-ar --ar-front-mind front.mind --ar-back-mind back.mind --dest-dir /absolute/output
~~~

Serve the generated ibom.html over localhost or HTTPS. Select AR, allow the camera and choose the matching board side. Diffuse light helps the tracker distinguish features. The lock control holds the pose for work in a fixed fixture. Release it when the board or camera moves.
