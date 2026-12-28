# LUMI · Open Source AI Companion

[Download Pocket](https://github.com/jetmil/LUMI/releases/latest/download/LUMI-Pocket.html) · [Русский](README.md) · [Release files](https://github.com/jetmil/LUMI/releases/latest)

Put an old phone on your desk. LUMI blinks, follows your touch, tries on sunglasses and sometimes lets a butterfly land on her face. The current interface and short replies are in Russian.

<img src="preview/butterfly.png" width="240" alt="LUMI and a butterfly">

**Pocket** runs as a single offline HTML file. Open it in a current browser. Touch the eyes, select a scene under «Сценки» or type «танцуй» in «Диалог». The built-in replies are scripted. No sign-in or API key is required.

**Web version** runs with Python 3.10+ and the standard library. Run `python serve.py` and visit [the local app](http://127.0.0.1:8765/). For a phone, host the contents of `docs/` on static HTTPS hosting. Install from the browser menu. Browser storage may be evicted.

**Vision** is opt-in in the web version. Select «Зрение» to download about 52 MB of pinned [MediaPipe assets](DEPENDENCIES.md). Frames are processed on the device. One face and one hand are tracked. Hold a gesture for two seconds. A hidden tab stops the camera. Optional browser dictation can send speech to the browser provider.

**Home** connects to a local Ollama model. Run `python serve.py --model NAME` with a local model from `ollama list`. Select Home in the top-left menu, close it and open «Диалог». Only text from Home, including up to three prior exchanges, goes to the loopback model. Static hosting and the standalone file do not provide Home. On Android with USB debugging, `adb reverse tcp:8765 tcp:8765` forwards the same local URL to your phone. Disconnect with `adb reverse --remove tcp:8765`.

**Rover** is a [differential drive simulator](ROVER.md). Hold the arrows to drive, release to stop. Optional face tracking turns the virtual chassis. No motor or physical robot is controlled.

Run `node --test test/core.test.js` and `python -m unittest discover -s test`. Build the offline HTML with `python tools/portable.py` in a fresh checkout.

LUMI source code is licensed under [GNU AGPL v3](LICENSE).
