# «Оптика» — 10 s eyewear commercial (1920×1080, 30 fps)

Fully procedural: Blender (`bpy`) / Cycles picture, synthesised score. No external assets.

    uv venv -p 3.13 v && uv pip install -p v/bin/python bpy==5.3.1 numpy scipy scikit-image opencv-python-headless openexr fonttools
    v/bin/python geometry.py geo.npz                        # SDF -> meshes
    v/bin/python scene.py geo.npz frames --frames 0-299 --spp 14   # resumable, skips finished frames
    v/bin/python audio.py score.wav
    v/bin/python post.py frames score.wav optika.mp4

Timing, camera and poses: `shot1`…`shot8` in `scene.py`. Type needs Inter Display Black (`FONT`).
Fast preview: `--scale 25 --spp 5`.
