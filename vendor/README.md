# Vendored face model runtime

- `face-api.js` is the browser build from [vladmandic/face-api](https://github.com/vladmandic/face-api) (MIT).
- `models/tiny_face_detector_model*` is the tiny detector from [justadudewhohacks/face-api.js](https://github.com/justadudewhohacks/face-api.js) (MIT).
- `models/face_landmark_68_model*` is the full 68-point landmark model; `models/face_landmark_68_tiny_model*` is the compact fallback. Both originate from the same MIT-licensed project.

Both projects are MIT-licensed. The full notices are in `LICENSE.face-api.md`; keep them with the files when redistributing. The bundled TensorFlow.js runtime is Apache 2.0.

`loadEngine()` in `assets/engine.js` points `faceapi.nets.tinyFaceDetector`, `faceapi.nets.faceLandmark68Net` and `faceapi.nets.faceLandmark68TinyNet` at `vendor/models`. The full landmark model is preferred; the compact model loads if the full one is unavailable. No network fetch is made for model weights.
