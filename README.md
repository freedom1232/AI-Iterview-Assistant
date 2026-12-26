# OfferPilot 4.0 · 本地 AI 面试教练

OfferPilot 面向准备实习和校招的求职者。输入简历和目标岗位后，它会制定面试计划，结合每轮回答选择追问、查本地知识库或切换话题，并在复盘里指出还可以补充哪些证据。

## 从源码开始体验

需要 Node.js 24 和 pnpm 11。本机模型为可选项。下面的命令会下载源码并启动规则模式。

```bash
git clone https://github.com/freedom1232/AI-Iterview-Assistant.git
cd AI-Iterview-Assistant
pnpm install --frozen-lockfile
pnpm dev
```

打开终端给出的本地地址，点击「使用示例」，选择「3 题」，再点击「开始模拟面试」。示例使用虚构项目，可以直接练习。面试进度旁可查看计划、决策依据和知识出处。

如需使用 Python 本地服务，先运行 `pnpm build`，再在项目根目录运行 `python -B local_server.py`。需要 Python 3.12。Windows 也可以在构建后双击 `启动面试.cmd`。保持窗口开启，打开 [本机面试页面](http://127.0.0.1:4185/)。

## 能做什么

- **面试前**　导入 DOCX、TXT 或包含文字层的 PDF，填写岗位描述，查看岗位匹配和简历中可能被追问的内容。PDF 最多 15 页，文件大小上限为 5 MB。
- **面试中**　按综合面试、项目深挖或行为面试练习。Agent 会依据回答选择追问、知识题或下一话题。相同指标出现不同数值时，会询问时间、样本和统计口径。
- **面试后**　逐题回看、改写回答、标记薄弱题或导出复盘。保存后，同岗位的新练习会参考最近五场已保存复盘中的表达线索安排补练。
- **本地推理**　开启 Qwen 后，模型从本轮允许的动作里选择，也可以生成追问。模型不可用、超时或结果被拦截时，规则会接手，页面会记录回退。

## 启用本机 Qwen 和语音识别

GitHub 仓库提供源码。模型、运行程序和虚拟环境需要在各自电脑上准备。当前一键启动和模型路径面向 Windows x64。

| 组件 | 放置位置 |
| --- | --- |
| Qwen2.5-1.5B-Instruct GGUF Q4_K_M | `.local/models/qwen.gguf` |
| llama.cpp Windows x64 CPU 运行包 | 解压到 `.local/runtime/`，使 `llama-server.exe` 和同包 DLL 位于该目录 |
| Vosk 小型中文模型（可选） | 解压到 `.local/models/vosk-model-small-cn-0.22/` |

模型可从 [Qwen 官方 GGUF 发布页](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF) 获取。推理程序见 [llama.cpp 发布页](https://github.com/ggml-org/llama.cpp/releases/tag/b13681)。服务会核对 GGUF 文件摘要，摘要写在 `local_server.py` 的 `MODELS` 中。Windows 可用 `Get-FileHash .local/models/qwen.gguf -Algorithm SHA256` 检查。

需要语音识别时，再从 [Vosk 模型页](https://alphacephei.com/vosk/models) 下载中文模型，并让运行本地服务的 Python 安装 `vosk==0.3.45`。如使用启动脚本，它会优先选用 `.local/venv/Scripts/python.exe`。

启动 Python 本地服务后，等页面显示 Qwen 就绪，再打开「本机 Qwen 追问与决策」。系统离线朗读取决于设备上已经安装的中文语音。

## 本机数据

简历由浏览器解析。启用 Qwen 时，当前题目、少量答题内容和近几轮的标签摘要交给 127.0.0.1 上的本机进程。暂存和复盘保存在当前浏览器，可能包含简历摘录和回答。共享设备上的其他使用者可能看到已保存的资料。语音在本机识别，练习记录只保存文字与统计。

Agent 的规则和评估依据关键词与表达线索，可能漏判。机器生成的问题也可能偏泛，复盘时请核对真实经历。

## 验证和项目资料

| 命令或资料 | 用途 |
| --- | --- |
| `pnpm test` | 115 项自动测试，其中 10 项覆盖 Agent 行为 |
| `pnpm build` | 生成 `dist` |
| `pnpm eval:agent` | 本机 Qwen 就绪后，复现 8 条虚构场景，记录动作、输出和回退 |
| [产品需求](PRODUCT.md) | 用户场景、Agent 行为和验收方式 |
| [技术架构](docs/ARCHITECTURE.md) | 计划、动作选择、模型校验和本地数据流 |
| [演示与面试手册](docs/DEMO.md) | 演示流程、简历写法和面试问答 |
| [评测报告](docs/EVALUATION.md) | 实测结果、原始记录和评测局限 |

前端使用 React、Vite 和 JavaScript。本机服务使用 Python、llama.cpp 和 Vosk。复盘页的 CountUp 组件保留了原始许可。见 [React Bits 许可证](public/LICENSE-react-bits.md)。
