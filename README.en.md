# LUMI · Open Source AI Companion

[Download Pocket](https://github.com/jetmil/LUMI/releases/latest/download/LUMI-Pocket.html) · [Русский](README.md) · [Release files](https://github.com/jetmil/LUMI/releases/latest)

Put an old phone on your desk. LUMI blinks, follows your touch, tries on sunglasses and sometimes lets a butterfly land on her face. The current interface and short replies are in Russian.

<img src="preview/butterfly.png" width="240" alt="LUMI and a butterfly">

**Pocket** runs as a single offline HTML file. Open it in a current browser. Touch the eyes, select a scene under «Сценки» or type «танцуй» in «Диалог». The built-in replies are scripted. No sign-in or API key is required.

**Web version** runs with Python 3.10+ and the standard library. Run `python serve.py` and visit [the local app](http://127.0.0.1:8765/). For a phone, host the contents of `docs/` on static HTTPS hosting. Install from the browser menu. Browser storage may be evicted.

**Vision** is opt-in in the web version. Select «Зрение» to download about 52 MB of pinned [MediaPipe assets](DEPENDENCIES.md). Frames are processed on the device. One face and one hand are tracked. Hold a gesture for two seconds. A hidden tab stops the camera. Optional browser dictation can send speech to the browser provider.

## Home with Ollama on WSL 2

On Windows, [install WSL 2 and Ubuntu](https://learn.microsoft.com/en-us/windows/wsl/install), then install [Ollama for Linux](https://ollama.com/download/linux) inside Ubuntu. Run Ollama and LUMI in the same distribution. If you already use [Ollama for Windows](https://ollama.com/download/windows), you can run both on Windows and use `python` instead of `python3`.

Check `ollama -v` and `ollama list`. If the server is down, run [`ollama serve`](https://docs.ollama.com/linux) in a second terminal. [Ollama 0.40.25](https://github.com/ollama/ollama/releases/tag/v0.40.25) added Muse Glimmer 1.5 support. Check both versions if the client and server differ.

### Muse Glimmer 1.5

For a PC with a 24 GB GPU, try [Meta's Muse Glimmer 1.5](https://ollama.com/library/muse-glimmer-1.5). The [30B download](https://ollama.com/library/muse-glimmer-1.5/tags) is about 19 GB. From the directory containing `serve.py`, run

```sh
ollama pull muse-glimmer-1.5:30b
python3 serve.py --model muse-glimmer-1.5:30b
```

### Gemma 3 4B

For a lighter option, choose [Gemma 3 4B](https://ollama.com/library/gemma3:4b) and run only the two commands below. The download is 3.4 GB. Allow extra memory at runtime.

```sh
ollama pull gemma3:4b
python3 serve.py --model gemma3:4b
```

### Start a conversation

Open [LUMI in your Windows browser](http://127.0.0.1:8765/). See [WSL localhost networking](https://learn.microsoft.com/en-us/windows/wsl/networking) if it does not load. Select Home in the top-left menu, close it and open «Диалог». Only text from Home, including up to three prior exchanges, goes to the loopback model. Static hosting and the standalone file do not provide Home. On Android with USB debugging, `adb reverse tcp:8765 tcp:8765` forwards the same local URL to your phone. Disconnect with `adb reverse --remove tcp:8765`.

### Optional coding harness

Home calls Ollama directly. Developers can also use the model separately with [Codex CLI](https://docs.ollama.com/integrations/codex) or [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness). Check available integrations with [`ollama launch --help`](https://docs.ollama.com/cli). If Codex CLI is installed in Ubuntu, run this from your project directory

```sh
ollama launch codex --model muse-glimmer-1.5:30b
```

The coding agent runs in its own terminal. LUMI has no access to the agent's tools or project files.

## Rover and development

**Rover** is a [differential drive simulator](ROVER.md). Hold the arrows to drive, release to stop. Optional face tracking turns the virtual chassis. No motor or physical robot is controlled.

Run `node --test test/core.test.js` and `python -m unittest discover -s test`. Build the offline HTML with `python tools/portable.py` in a fresh checkout.

LUMI source code is licensed under [GNU AGPL v3](LICENSE).
