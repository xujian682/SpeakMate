# Third-party components

The MIT license in LICENSE applies to SpeakMate code only. The Windows package retains the component license files supplied in the Python distribution and wheel metadata. See runtime/LICENSE.txt and runtime/*dist-info/licenses or LICENSE files. Exact package versions are in requirements.lock.

- [CPython embedded distribution](https://www.python.org/downloads/release/python-31314/) – PSF license and included notices.
- [Whisper](https://github.com/openai/whisper) and [converted base.en](https://huggingface.co/Systran/faster-whisper-base.en), revision 3d3d5dee26484f91867d81cb899cfcf72b96be6c. Whisper model weights are MIT licensed, Copyright (c) 2022 OpenAI. The permission and warranty terms in LICENSE apply with this attribution.
- [faster-whisper](https://github.com/SYSTRAN/faster-whisper/tree/v1.2.1) and [CTranslate2](https://github.com/OpenNMT/CTranslate2/tree/v4.6.0) – MIT. CTranslate2 Copyright (c) 2017 OpenNMT. See upstream LICENSE files for attribution.
- [PyAV](https://github.com/PyAV-Org/PyAV/tree/v16.0.1) includes dynamically linked [FFmpeg](https://ffmpeg.org/legal.html) and codec libraries in runtime/av.libs. Those binaries retain their own license terms, including GPL/LGPL where applicable. Build recipes and source references are maintained at [PyAV-Org/pyav-ffmpeg](https://github.com/PyAV-Org/pyav-ffmpeg).
- [ONNX Runtime](https://github.com/microsoft/onnxruntime), [NumPy](https://numpy.org/), [Hugging Face](https://github.com/huggingface/huggingface_hub) and their dependencies retain their respective licenses.

DeepSeek is an external service. No account, API key or usage credits are provided.
