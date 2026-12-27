/* LM Studio 简体中文补充汉化 —— 界面硬编码英文的 DOM 层替换（仅影响显示文本）
 *
 * 背景：LM Studio 0.4.32 有大量界面文案直接写死在 React 代码里，不经过官方 i18n 词典，
 * 所以即使选择“简体中文”，侧边栏、设置项等仍显示英文。本脚本按“整段文本精确匹配”
 * 在显示层替换为中文，不修改任何程序逻辑；仅在 html[lang^="zh"] 时生效。
 * 恢复方法：删除 renderer 目录下的本文件，并还原 index.html 中对它的引用。
 */
(function () {
  'use strict';
  if (window.__lmStudioZhDomPatchInstalled) return;
  window.__lmStudioZhDomPatchInstalled = true;

  var MAP = {
  "Select a model to load": "选择要加载的模型",
  "Set system prompt": "设置系统提示",
  "Assistant": "助手",
  "Add": "添加",
  "Insert a message into the context without triggering prediction": "在不触发模型生成的情况下，将消息插入上下文",
  "Send": "发送",
  "Send your prompt and conversation history to the model for processing": "将你的提示词和对话历史发送给模型处理",
  "Eject": "卸载",
  "Eject the model from memory": "从内存中卸载模型",
  "Cancel": "取消",
  "Load": "加载",
  "Advanced": "高级",
  "Chat": "聊天",
  "Chats": "聊天列表",
  "New": "新建聊天",
  "New Folder": "新建文件夹",
  "View Mode": "视图模式",
  "No chat selected": "未选择聊天",
  "Chat view options": "聊天视图选项",
  "Display Settings": "显示设置",
  "Select a chat": "请选择一个聊天",
  "Unnamed Chat": "未命名聊天",
  "Folder is Empty": "文件夹为空",
  "Token count": "Token 数",
  "Input token count": "输入 Token 数",
  "Conversation Notes": "对话笔记",
  "Add a note": "添加笔记",
  "Add another note": "再加一条笔记",
  "Type your notes here...": "在这里输入你的笔记…",
  "Delete note": "删除笔记",
  "Note": "笔记",
  "Copy note content": "复制笔记内容",
  "Failed to send message": "发送消息失败",
  "Attach File": "附加文件",
  "Attach image": "附加图片",
  "Delete message": "删除消息",
  "Are you sure you want to delete this message?": "确定要删除这条消息吗？",
  "Copy message": "复制消息",
  "Edit message": "编辑消息",
  "Regenerate message": "重新生成消息",
  "Failed to regenerate message": "重新生成消息失败",
  "Branch chat after this message": "从此消息创建聊天分支",
  "Failed to branch chat": "创建聊天分支失败",
  "Continue assistant message": "继续生成助手回复",
  "Failed to continue assistant message": "继续生成助手回复失败",
  "Generate AI Response": "生成 AI 回复",
  "Failed to generate AI response": "生成 AI 回复失败",
  "Reload last used model": "重新加载上次使用的模型",
  "Failed to load last used model.": "加载上次使用的模型失败。",
  "Clear last used model": "清除上次使用的模型",
  "Failed to clear last used model.": "清除上次使用的模型失败。",
  "Use current model": "使用当前模型",
  "Failed to change to last used model.": "切换到上次使用的模型失败。",
  "Load a model": "加载模型",
  "Currently viewing the original message. Click to view the preprocessed message.": "当前查看的是原始消息。点击以查看预处理后的消息。",
  "Currently viewing the preprocessed message. Click to view the original message.": "当前查看的是预处理后的消息。点击以查看原始消息。",
  "Keep changes?": "保留更改？",
  "You have made changes to a message. Do you want to keep them?": "你对消息做了修改，要保留这些更改吗？",
  "Continue Editing": "继续编辑",
  "Save": "保存",
  "Discard Changes": "放弃更改",
  "Manually choose model load parameters": "手动选择模型加载参数",
  "Failed to move": "移动失败",
  "Failed to rename": "重命名失败",
  "New Chat...": "新建聊天…",
  "Failed to create chat at root": "在根目录创建聊天失败",
  "New Folder...": "新建文件夹…",
  "Failed to create folder at root": "在根目录创建文件夹失败",
  "Failed to create folder": "创建文件夹失败",
  "Reveal in Finder": "在 Finder 中显示",
  "Reveal in File Explorer": "在文件资源管理器中显示",
  "Failed to create chat": "创建聊天失败",
  "Failed to delete chat": "删除聊天失败",
  "Model does not support image input": "模型不支持图片输入",
  "Unsupported image type - only": "不支持的图片类型，仅支持",
  "Unsupported file type - only images, PDFs and .txt files are supported.": "不支持的文件类型，仅支持图片、PDF 和 .txt 文件。",
  "Failed to upload file": "文件上传失败",
  "Failed to add file to chat": "无法将文件添加到对话",
  "Error": "错误",
  "Model is busy": "模型正忙",
  "Please wait until the model finishes and try again": "请等待模型完成当前任务后再试",
  "No model selected": "未选择模型",
  "Message queued, will be sent when the model finishes loading": "消息已排队，将在模型加载完成后发送",
  "Select a model to send a message": "请选择一个模型再发送消息",
  "Failed to unload the model": "卸载模型失败",
  "The AI is thinking...": "AI 正在思考…",
  "Intermediate steps hidden. Click to expand.": "中间步骤已隐藏。点击以展开。",
  "Click to expand intermediate steps": "点击以展开中间步骤",
  "Click to collapse intermediate steps": "点击以折叠中间步骤",
  "Appearance": "外观",
  "Plaintext": "纯文本",
  "Monospace": "等宽字体",
  "Visualize accepted draft tokens": "可视化已采纳的草稿 Token",
  "Accepted draft token": "已采纳的草稿 Token",
  "Accepted draft tokens": "已采纳的草稿 Token",
  "View mode selection is disabled when visualizing draft tokens.": "可视化草稿 Token 时无法切换显示模式。",
  "Font Size": "字体大小",
  "Default": "默认",
  "Large": "大号",
  "Small": "小号",
  "Show Debug Info Blocks": "显示调试信息块",
  "Expand reasoning blocks by default": "默认展开推理块",
  "Expand chat container to window width": "聊天区域铺满窗口宽度",
  "Show chat utility menu labels": "显示聊天工具栏的文字标签",
  "Clear all messages...": "清空所有消息…",
  "Duplicate chat": "复制聊天",
  "Duplicate": "创建副本",
  "Are you sure you want to clear all messages in this chat?": "确定要清空此聊天中的所有消息吗？",
  "Indexing model files... (this might take a moment)": "正在索引模型文件…（可能需要稍等片刻）",
  "Downloading your first LLM...": "正在下载你的第一个模型…",
  "No LLMs yet! Download one to get started!": "还没有模型！下载一个开始使用吧！",
  "No model instance selected": "未选择模型实例",
  "Reset": "重置",
  "Show advanced settings": "显示高级设置",
  "All": "全部",
  "Basic": "基础",
  "Load or save presets and experiment with model parameter overrides": "加载或保存预设，并尝试覆盖模型参数",
  "Prediction Parameters": "推理参数",
  "Experiment with parameters that impact the prediction.": "调整会影响推理结果的参数。",
  "Sampling": "采样",
  "Expand all": "展开所有",
  "Config Overrides": "配置覆盖",
  "You have no unsaved changes - edit values above to see overrides here.": "当前没有未保存的更改——编辑上方的数值后，覆盖项会显示在这里。",
  "Load a model to view configurable parameters": "加载模型以查看可配置参数",
  "No configurable parameters": "无可配置参数",
  "Experiment with basic parameters which impact text generation.": "尝试影响文本生成的基础参数。",
  "Load Parameters": "加载参数",
  "Settings to control the way the model is initialized and loaded into memory.": "控制模型初始化和加载到内存的方式的设置。",
  "Reload to apply changes": "重新加载以应用更改",
  "Failed to reload the model": "重新加载模型失败",
  "Discard changes": "放弃更改",
  "Load a model to see options": "加载模型以查看选项",
  "The config schematics contains errors in the following fields:": "配置结构在以下字段中存在错误：",
  "System Prompt": "系统提示",
  "Guidelines for the AI": "给 AI 的指导说明",
  "Editor": "编辑器",
  "Close Editor": "关闭编辑器",
  "Opened in Editor...": "在编辑器中打开…",
  "Edit System Prompt...": "编辑系统提示词…",
  "Add instructions...": "添加说明…",
  "Add instructions": "添加说明",
  "Temperature": "温度",
  "Top K Sampling": "Top K 采样",
  "CPU Threads": "CPU 线程",
  "Number of CPU threads to use during inference": "推理期间使用的 CPU 线程数",
  "Limit Response Length": "限制回复长度",
  "Optionally cap the length of the AI's response": "可选择限制 AI 回复的最大长度",
  "Maximum response length (tokens)": "最大回复长度（Token）",
  "Reasoning Budget": "推理预算",
  "Token budget for thinking: off for unrestricted, 0 for immediate end, N > 0 for token budget": "用于思考的 Token 预算：关闭表示不限制，0 表示立即结束，N > 0 表示 Token 预算上限",
  "Repeat Penalty": "重复惩罚",
  "How much to discourage repeating the same token": "在多大程度上抑制重复相同的 Token",
  "Min P Sampling": "最小 P 采样",
  "Minimum base probability for a token to be selected for output": "Token 被纳入候选的最低相对概率",
  "Top P Sampling": "Top P 采样",
  "Minimum cumulative probability for the possible next tokens. Acts similarly to temperature": "可能的下一个 Token 所需的最低累计概率，作用类似于温度",
  "Stop Strings": "停止字符串",
  "Strings that should stop the model from generating more tokens": "遇到后会停止模型继续生成 Token 的字符串",
  "Specific strings that when encountered will stop the model from generating more tokens": "遇到这些特定字符串时，模型将停止生成更多 Token",
  "Enter a string and press ⏎": "输入一个字符串并按 ⏎",
  "Context Overflow": "上下文溢出",
  "How the model should behave when the conversation grows too large for it to handle": "当对话过长、超出模型处理能力时，模型应如何处理",
  "Decide what to do when the conversation exceeds the size of the model's working memory ('context')": "决定当对话超出模型工作记忆（“上下文”）容量时该怎么做",
  "Frequency Penalty": "频率惩罚",
  "Presence Penalty": "存在惩罚",
  "Tail-Free Sampling": "尾部自由采样",
  "Locally Typical Sampling": "局部典型采样",
  "XTC Sampling Probability": "XTC 采样概率",
  "XTC Sampling Threshold": "XTC 采样阈值",
  "A higher value discourages the model from repeating itself": "值越高，越能抑制模型重复自身",
  "Seed": "随机种子",
  "Structured Output": "结构化输出",
  "Tool Use": "工具调用",
  "Pass this through the request body as `tools` when using the server API": "通过服务端 API 调用时，请将其作为 `tools` 字段传入请求体",
  "Prompt Template": "提示模板",
  "Chat Template": "聊天模板",
  "Draft Tokens to Generate": "草稿生成 Token 数",
  "Drafting Probability Cutoff": "草稿概率阈值",
  "Min Draft Size": "最小草稿长度",
  "Max Draft Size": "最大草稿长度",
  "Draft Model": "草稿模型",
  "Reasoning Section Parsing": "推理过程解析方式",
  "How to parse reasoning sections in the model's output": "控制如何解析模型输出中的推理过程",
  "Main GPU": "主 GPU",
  "The GPU to prioritize for model computation": "模型计算首选的 GPU",
  "Select main GPU...": "选择主 GPU…",
  "Split Strategy": "拆分策略",
  "How to split model computation across GPUs": "如何跨 GPU 拆分模型计算",
  "Select split strategy...": "选择拆分策略…",
  "Offload KV Cache to GPU Memory": "将 KV 缓存卸载到 GPU 内存",
  "Offload the KV cache to GPU memory. Improves performance but requires more GPU memory": "将 KV 缓存卸载到 GPU 显存。这可以提高性能，但需要更多 GPU 显存",
  "Max Concurrent Predictions": "最大并发推理数",
  "Unified KV Cache": "统一 KV 缓存",
  "Context Checkpoints": "上下文检查点",
  "Reasoning Budget Message": "推理预算提示消息",
  "Message injected before the end-of-thinking tag when reasoning budget is exhausted (default: none)": "推理预算耗尽时，插入在思考结束标签之前的提示消息（默认：无）",
  "Limit Model Offload to Dedicated GPU Memory": "限制模型卸载至专用 GPU 内存",
  "OFF: Allow model weights to offload to shared memory if dedicated GPU memory is full": "关闭：当专用 GPU 显存已满时，允许将模型权重卸载到共享内存",
  "Model offload limited to dedicated GPU memory. Actual number of offloaded layers may differ": "模型的卸载仅限于专用 GPU 内存。实际卸载的层数可能会有所不同",
  "All GPUs are currently disabled. Enable at least one to offload": "所有 GPU 当前均已禁用。请至少启用一个 GPU 才能进行卸载",
  "Context Length": "上下文长度",
  "Setting a high value for context length can significantly impact memory usage": "将上下文长度设得过高会显著增加内存占用",
  "The seed for the random number generator used in text generation. -1 is random": "用于文本生成的随机数生成器的种子。-1 表示随机",
  "Random Seed: Sets the seed for random number generation to ensure reproducible results": "随机种子：设置随机数生成的种子以确保可重复的结果",
  "Number of layers for which to force MoE weights onto CPU": "强制将 MoE 专家权重放到 CPU 的层数",
  "Automatic Optimize Based on Hardware": "根据硬件自动优化",
  "Let llama.cpp choose context and GPU placement at load time based on available memory": "让 llama.cpp 在加载时根据可用内存自动选择上下文长度和 GPU 分配",
  "Evaluation Batch Size": "批处理大小",
  "RoPE Frequency Base": "RoPE 频率基",
  "RoPE Frequency Scale": "RoPE 频率比例",
  "Context length is scaled by this factor to extend effective context using RoPE": "上下文长度会乘以该系数，以使用 RoPE 扩展有效上下文",
  "Automatic Context Sizing": "自动调整上下文长度",
  "Let the MLX runtime choose a safe context length at load time based on available memory": "让 MLX 运行时在加载时根据可用内存选择安全的上下文长度",
  "Let the runtime choose a safe context length at load time based on available memory": "让运行时在加载时根据可用内存选择安全的上下文长度",
  "Prompt Disk Cache": "提示磁盘缓存",
  "Reuse prompt states across requests by caching them on disk": "将提示状态缓存到磁盘，以便在不同请求间复用",
  "GPU Offload": "GPU 卸载比例",
  "Number of discrete model layers to compute on the GPU for GPU acceleration": "卸载到 GPU 上计算的模型层数，用于 GPU 加速",
  "Set the number of layers to offload to the GPU.": "设置卸载到 GPU 的层数。",
  "Decreases memory usage and generation time on some models": "降低某些模型的内存使用量和生成时间",
  "Accelerates attention mechanisms for faster and more efficient processing": "加速注意力机制，让处理更快、更高效",
  "Number of Experts": "专家数量",
  "Number of experts to use in the model": "模型中使用的专家数量",
  "The number of experts to use in the model": "模型中使用的专家数量",
  "Keep Model in Memory": "保持模型在内存中",
  "Use FP16 For KV Cache": "KV 缓存使用 FP16",
  "Reduces memory usage by storing cache in half-precision (FP16)": "以半精度（FP16）存储缓存，从而减少内存占用",
  "Try mmap()": "尝试 mmap()",
  "Load model files directly from disk to memory": "直接从磁盘加载模型文件到内存",
  "CPU Thread Pool Size": "CPU 线程池大小",
  "Number of CPU threads to allocate to the thread pool used for model computation": "为模型计算分配的 CPU 线程池线程数",
  "K Cache Quantization Type": "K 缓存量化类型",
  "V Cache Quantization Type": "V 缓存量化类型",
  "Can only be turned on when Flash Attention is enabled": "仅在启用 Flash Attention 时可用",
  "Context Length setting is ignored when using KV Cache Quantization": "启用 KV 缓存量化时，上下文长度设置将被忽略",
  "KV Cache Quantization: Group Size": "KV 缓存量化分组大小",
  "KV Cache Quantization: Start quantizing when ctx crosses this length": "KV 缓存量化：上下文达到此长度后开始量化",
  "Context length threshold to start quantizating the KV cache": "达到此上下文长度后开始对 KV 缓存进行量化",
  "KV cache quantization bits": "KV 缓存量化位数",
  "Number of bits to quantize the KV cache to": "KV 缓存量化所用的位数",
  "Bits": "位数",
  "Group size strategy": "分组策略",
  "Accuracy": "高精度",
  "Speedy": "极速",
  "Start quantizing when ctx reaches this length": "达到此上下文长度后开始量化",
  "Sets the number of tokens processed together in one batch during evaluation": "设置评估期间每个批次一起处理的 Token 数",
  "The seed for the random number generator used in text generation. -1 is random seed": "用于文本生成的随机数生成器的种子。-1 表示随机种子",
  "No models selected": "未选择模型",
  "API Identifier": "API 标识符",
  "Auto Unload If Idle (TTL)": "空闲时自动卸载",
  "If set, the model will be automatically unloaded after being idle for the specified amount of time.": "如设置，模型在空闲指定时间后将自动卸载。",
  "Random Seed": "随机种子",
  "Unrestricted": "不限制",
  "Auto": "自动",
  "GPU Split Configuration": "GPU 分配配置",
  "Set an Environment Variable": "设置环境变量",
  "Local Server": "本地服务器",
  "LM Runtimes": "LM 运行时",
  "Load settings": "加载设置",
  "No models loaded": "没有已加载的模型",
  "Server Options": "服务器选项",
  "Configurable Options": "可配置选项",
  "The port to listen on": "监听的端口",
  "Auto-start server": "自动启动服务器",
  "Automatically turn on LM Studio's local LLMs server on app or service start": "启动应用或服务时，自动开启 LM Studio 的本地模型服务器",
  "Port number must be an integer": "端口号必须是整数",
  "Port must be between 1 and 65535": "端口号必须介于 1 到 65535 之间",
  "Enable CORS": "启用 CORS",
  "CORS might be required when making requests from a web page or VS Code / other extension.": "当从网页或 VS Code 或其他扩展发起请求时，可能需要启用 CORS。",
  "Allow cross-origin requests": "允许跨源请求",
  "Serve on Local Network": "在局域网中共享服务",
  "Expose server to devices on the network": "允许局域网内的其他设备访问服务器",
  "Whether to allow connections from other devices on the network.": "是否允许来自网络中其他设备的连接。",
  "If not checked, the server will only listen on localhost.": "如果未选中，服务器将仅监听本地主机。",
  "Verbose Logging": "详细日志",
  "Enable verbose logging for the local server": "为本地服务器启用详细日志记录",
  "Log Prompts and Responses": "记录提示词和回复",
  "Local request / response logging settings": "本地请求/响应的日志记录设置",
  "Whether to log prompts and/or the response in the local server log file.": "是否在本地服务器日志文件中记录提示词和/或回复。",
  "Redact Content": "内容脱敏",
  "Log Incoming Tokens": "记录传入 Token",
  "Whether to log each token as they are being generated.": "是否在生成每个 Token 时记录日志。",
  "File Logging Mode": "文件日志模式",
  "OFF": "关",
  "Don't create log files": "不创建日志文件",
  "Succinct": "精简",
  "Log the same content as in the console. Long requests will be truncated.": "记录与控制台相同的内容。长请求将被截断。",
  "Full": "完整",
  "Don't truncate long requests.": "不对长请求进行截断。",
  "Just-in-Time Model Loading": "JIT（即时）模型加载",
  "Failed to load model": "加载模型失败",
  "Auto unload unused JIT loaded models": "自动卸载未使用的即时加载模型",
  "Max idle TTL": "最大空闲时长（TTL）",
  "Only Keep Last JIT Loaded Model": "仅保留最后一个即时加载的模型",
  "Ensure at most 1 model is loaded via JIT at any given time (unloads previous model)": "确保任意时刻最多通过 JIT 加载 1 个模型（会卸载之前的模型）",
  "Allow Remote MCP": "允许远程 MCP",
  "Off": "关闭",
  "Don't allow server requests to use MCP": "不允许服务器请求使用 MCP",
  "Remote": "远程",
  "Allow connection to remote MCP servers": "允许连接远程 MCP 服务器",
  "Failed to start the server": "启动服务器失败",
  "Failed to stop the server": "停止服务器失败",
  "Jump to bottom": "跳转到底部",
  "Open server logs folder": "打开服务器日志文件夹",
  "Runtime settings": "运行时设置",
  "Selections": "运行时选择",
  "Select an engine to use for each model format": "为每种模型格式选择要使用的推理引擎",
  "Show all extension packs": "显示所有扩展包",
  "Select an engine": "选择一个运行时",
  "Frameworks": "框架",
  "Select a framework to use for each functionality": "为每个功能选择要使用的框架",
  "Built-in parser": "内置解析器",
  "Document Parser": "文档解析器",
  "Select a document parser": "请选择文档解析器",
  "Uninstall": "卸载",
  "Uninstalling this runtime will remove it from the system. This action is irreversible.": "卸载此运行时将从系统中移除它，且无法恢复。",
  "Some files may only be removed after LM Studio is restarted.": "某些文件可能需要在重启 LM Studio 后才能被移除。",
  "Failed to uninstall runtime": "卸载运行时失败",
  "Continue and Uninstall": "继续并卸载",
  "No compatible runtimes found": "未找到兼容的运行时",
  "This runtime was determined to be incompatible with your machine. It will most likely not work.": "此运行时被判定为与你的电脑不兼容，很可能无法正常工作。",
  "No runtimes found": "未找到运行时",
  "No configurable inference parameters available for this model type": "此模型类型没有可配置的推理参数",
  "OpenAI-like": "OpenAI 兼容",
  "List the currently loaded models": "列出当前已加载的模型",
  "Chat completions. Send a chat history to the model to predict the next assistant response": "聊天补全。将聊天记录发送给模型，预测下一条助手回复。",
  "Text Embedding. Generate text embeddings for a given text input. Takes a string or array of strings.": "文本嵌入。为给定的文本输入生成文本嵌入。接受字符串或字符串数组。",
  "List available models": "列出可用模型",
  "Load a model with options": "加载模型并指定选项",
  "Download a model": "下载模型",
  "Chat with a model. Supports stateful multi-turn conversations and MCP": "与模型聊天。支持有状态的多轮对话和 MCP",
  "Get the status of a model download": "获取模型下载状态",
  "Anthropic-compatible": "Anthropic 兼容",
  "Save Settings as a New Virtual Model": "将设置另存为新的虚拟模型",
  "Failed to save settings as a new virtual model": "将设置另存为新的虚拟模型失败",
  "API Configuration": "API 配置",
  "Collections": "集合",
  "Error loading collection details, please try a refresh above": "加载集合详情出错，请尝试点击上方的刷新按钮",
  "Bookmarks": "书签",
  "Search local models by name or author...": "按名称或作者搜索 Hugging Face 上的模型…",
  "There was an error fetching results from Hugging Face, please try again later": "从 Hugging Face 获取结果时出现错误，请稍后再试",
  "Sort by": "排序依据",
  "Best Match": "最佳匹配",
  "Most Likes": "点赞最多",
  "Most Downloads": "下载最多",
  "Recently Updated": "最近更新",
  "Recently Created": "最近创建",
  "Full GPU Offload Possible": "可完全放入 GPU 显存",
  "This model might fit entirely in your GPU's memory. This could considerably speed up inference.": "此模型可能完全放入你的 GPU 显存中，通常能显著加快推理速度。",
  "Partial GPU Offload Possible": "可部分放入 GPU 显存",
  "Likely Fit": "预计可装入内存",
  "This model is likely to fit in your machine's memory.": "此模型预计可以装入你电脑的内存中。",
  "Likely too large": "预计过大",
  "Recommended": "推荐",
  "Based on your hardware, this option is recommended.": "根据你的硬件情况，推荐选择此选项。",
  "Downloaded": "已下载",
  "Failed to start download": "开始下载失败",
  "Refresh feed": "刷新列表",
  "Extracting files...": "正在解压…",
  "Updating model data...": "正在更新模型数据…",
  "Notifying user...": "正在通知用户…",
  "Writing metadata...": "正在写入元数据…",
  "Updating selected version...": "正在更新所选版本…",
  "Deleting unused extensions...": "正在删除未使用的扩展…",
  "Installing plugin...": "正在安装插件…",
  "Uninstalling plugin...": "正在卸载插件…",
  "Installing in WSL...": "正在 WSL 中安装…",
  "Finalizing download... (this may take a few moments)": "正在完成下载…（可能需要稍等片刻）",
  "No compatible options available for download": "没有兼容的下载选项",
  "Download model from Hugging Face 🤗": "从 Hugging Face 下载模型 🤗",
  "Select recommended": "选择推荐项",
  "Select download option": "选择下载选项",
  "Likely the best option for most users": "对大多数用户来说可能是最佳选项",
  "Download": "下载",
  "Nevermind": "取消",
  "Hugging Face Model Found ✅": "找到 Hugging Face 模型 ✅",
  "Good news! This model file is already available on your local machine.": "好消息！此模型文件已经存在于你的电脑上。",
  "Ruh roh, we were unable to find this model": "糟糕，找不到这个模型",
  "Double check the model name and consider trying a different download option.": "请再次检查模型名称，并考虑尝试不同的下载选项。",
  "Downloads": "下载",
  "Ongoing": "进行中",
  "Completed": "已完成",
  "My Models": "我的模型",
  "Filter models...": "筛选模型…",
  "Your models will show up here.": "你的模型会显示在这里。",
  "Go and explore some local LLMs!": "去探索一些本地模型吧！",
  "Arch": "架构",
  "Params": "参数量",
  "Publisher": "发布者",
  "Name": "名称",
  "Model Key": "模型标识",
  "Size": "大小",
  "Modified": "修改日期",
  "Actions": "操作",
  "Quant": "量化规格",
  "Embedding Model": "嵌入模型",
  "Delete": "删除",
  "Delete Model": "删除模型",
  "Failed to delete model": "删除模型失败",
  "Bundled": "内置",
  "Indexing models... This may take a few seconds": "正在索引模型…这可能需要几秒钟",
  "Indexing models...": "正在索引模型…",
  "Failed to index the following folder:": "无法索引以下文件夹：",
  "Failed to index the following folders:": "无法索引以下文件夹：",
  "Failed to index the following model:": "无法索引以下模型：",
  "Failed to index the following models:": "无法索引以下模型：",
  "Invalid virtual model manifest (model.yaml):": "虚拟模型清单（model.yaml）无效：",
  "Failed to resolve the following virtual model:": "无法解析以下虚拟模型：",
  "Failed to resolve the following virtual models:": "无法解析以下虚拟模型：",
  "Circular dependency detected.": "检测到循环依赖。",
  "Fix": "修复",
  "Reveal in Explorer": "在文件资源管理器中显示",
  "Failed to reveal": "显示失败",
  "Models Directory": "模型目录",
  "Change...": "更改…",
  "Failed to change models directory": "更改模型目录失败",
  "Reset to Default Path": "重置为默认路径",
  "Open in File Explorer": "在文件资源管理器中打开",
  "Failed to open in Finder": "在 Finder 中显示失败",
  "Failed to open in File Explorer": "在文件资源管理器中打开失败",
  "Refresh model list": "刷新模型列表",
  "Loaded": "已加载",
  "Loading": "加载中",
  "Unloaded": "未加载",
  "Unloading": "卸载中",
  "Idle": "空闲",
  "This model is pinned. Right click to unpin.": "此模型已置顶。右键点击可取消置顶。",
  "Last Used": "上次使用",
  "Pin to Top": "固定到顶部",
  "Unpin": "取消固定",
  "Copy Absolute Path": "复制绝对路径",
  "Copy Model Path": "复制模型路径",
  "Copy Default Identifier": "复制默认标识符",
  "Show Raw Metadata": "查看原始元数据",
  "Open on Hugging Face": "在 Hugging Face 上打开",
  "More Actions": "更多操作",
  "Get Info": "获取信息",
  "Edit model default config": "编辑模型默认配置",
  "Edit model default config (* has overrides)": "编辑模型默认配置（* 表示有覆盖项）",
  "This model can process image inputs": "此模型支持图像输入",
  "This model has been trained for tool use": "此模型经过工具调用训练",
  "Vision Enabled": "此模型支持图像输入",
  "Trained for Tool Use": "已训练支持工具调用",
  "Load Model": "加载模型",
  "Clear Changes": "清除更改",
  "Click on a model to load it": "点击模型以加载",
  "Configure the model load parameters": "配置模型加载参数",
  "Estimated Memory Usage": "预计内存占用",
  "Total": "总计",
  "Memory estimate unavailable for this model": "无法估算此模型的内存占用",
  "Not enough resources to load the model with the current settings": "当前设置下资源不足，无法加载模型",
  "Options": "选项",
  "It appears your system does not have enough memory to load this model.": "你的系统似乎没有足够的内存来加载此模型。",
  "Loading a model that is too large may overload your system and cause it to freeze.": "加载过大的模型可能导致系统过载甚至卡死。",
  "Skip onboarding": "跳过新手引导",
  "Next": "下一步",
  "Back": "返回",
  "Finish": "完成",
  "App Settings": "应用设置",
  "Account": "账户",
  "App Update": "应用更新",
  "Checking for updates...": "正在检查更新…",
  "Check for updates": "检查更新",
  "Failed to check for updates": "检查更新失败",
  "A new version of LM Studio is available! 🎉": "LM Studio 有新版本可用！🎉",
  "A new beta version of LM Studio is available! 🛠️🎉": "LM Studio 推出了新的测试版！🛠️🎉",
  "Downloading update...": "正在下载更新…",
  "Download Completed!": "下载完成！",
  "LM Studio update is ready": "更新下载成功！",
  "Update Failed!": "更新失败！",
  "You are currently on:": "当前版本为：",
  "The latest version is:": "最新版本为：",
  "Update Now": "立即更新",
  "Download Update": "下载更新",
  "The app needs to be restarted to apply the update": "更新已下载完成，重启应用即可生效",
  "Relaunch app to apply update": "重启应用以完成更新",
  "Release Notes": "更新日志",
  "New in Beta: Tool Use and Function Calls API": "测试版新功能：工具调用与函数调用 API",
  "Drop-in replacement for OpenAI Tool Use with select models such as Llama 3.1/3.2, Mistral, and Qwen.": "可直接替代 OpenAI 的工具调用，支持 Llama 3.1/3.2、Mistral、Qwen 等精选模型。",
  "Head to the developer page to try it out": "前往开发者页面体验",
  "I'll do it later": "稍后再说",
  "App update failed. Please double-check your internet connection or try again later.": "应用更新失败。请检查网络连接后重试。",
  "Retry in background": "后台重试",
  "Later": "稍后",
  "Remind me later": "稍后提醒我",
  "Failed to download update": "下载更新失败",
  "Install and relaunch": "安装并重新启动",
  "Preferences": "偏好设置",
  "Show side button labels": "显示侧边按钮文字",
  "My Models: always show full model file name": "在“我的模型”中始终显示完整模型文件名",
  "Color Theme": "主题",
  "Navigation Bar position": "导航栏位置",
  "Top": "顶部",
  "Left": "左侧",
  "User Interface Complexity Level": "用户界面复杂度级别",
  "Choose a default UI complexity level": "选择默认的界面复杂度级别",
  "Power User": "高级用户",
  "Developer": "开发者",
  "Chat Settings": "聊天设置",
  "Always show prompt template in Chat sidebar": "始终在聊天侧栏显示提示词模板",
  "Highlight chat message on hover": "鼠标悬停时高亮显示聊天消息",
  "Double click on a chat message to edit": "双击聊天消息以编辑",
  "Chat AI Naming": "AI 为聊天命名",
  "AI-generated Chat Names": "AI 生成的聊天名称",
  "Never": "从不",
  "Don't create AI-generated chat names": "不生成 AI 聊天名称",
  "Decides whether to create names based on generation speed": "根据生成速度决定是否生成 AI 聊天名称",
  "Always": "始终",
  "Create AI-generated chat names regardless of generation speed": "无论生成速度如何，都生成 AI 聊天名称",
  "Use emojis in AI-generated chat names": "在 AI 生成的聊天名称中使用表情符号",
  "Keyboard Shortcuts": "键盘快捷键",
  "Use": "使用",
  "Onboarding Hints": "新手提示",
  "Dismissed Onboarding Hints": "已关闭的新手提示",
  "Click to reenable this onboarding hint": "点击以重新启用此新手提示",
  "Reset All Onboarding Hints": "重置所有新手提示",
  "No dismissed hints, currently all onboarding helper hints will appear until next dismissed": "没有已关闭的提示。目前所有新手提示都会显示，直到你将其关闭。",
  "Chat first time experience": "首次聊天体验",
  "Mark Completed": "标记为已完成",
  "Show prompt suggestions when creating a new chat": "创建新聊天时显示提示建议",
  "Dark": "深色",
  "Light": "浅色",
  "Sepia": "护眼",
  "When selecting a model to load, first unload any currently loaded ones": "选择要加载的模型时，先卸载所有当前已加载的模型",
  "App Language": "应用语言",
  "Choose app language (still in development)": "选择应用语言（仍在开发中）",
  "Local LLM Service (headless)": "本地 LLM 服务（无界面）",
  "Model Defaults": "模型默认设置",
  "Show experimental features": "显示实验性功能",
  "App first load experience": "应用首次加载体验",
  "Show debug info blocks in chat": "在聊天中显示调试信息块",
  "Auto load a bundled LLM model on start": "启动时自动加载内置模型",
  "Show release notes": "显示更新日志",
  "Hide release notes": "隐藏更新日志",
  "Newer backends are available!": "有新的运行时可用！",
  "Go to developers page": "前往开发者页面",
  "LM Studio Extension Packs Download Channel": "LM Studio 扩展包下载渠道",
  "Stable": "稳定版",
  "Dev": "开发版",
  "Runtime download channel": "运行时下载渠道",
  "Updates Channel": "更新渠道",
  "Alpha": "Alpha 版",
  "App update channel": "应用更新渠道",
  "Minimum AutoFit context length": "AutoFit 最小上下文长度",
  "Model loading guardrails": "模型加载保护",
  "OFF (Not Recommended)": "关闭（不推荐）",
  "No precautions against system overload": "不对系统过载采取预防措施",
  "Relaxed": "宽松",
  "Mild precautions against system overload": "对系统过载采取轻度防护",
  "Moderate precautions against system overload": "对系统过载采取中度防护",
  "Strict": "严格",
  "Strong precautions against system overload": "对系统过载采取严格防护",
  "Custom": "自定义",
  "Set your own limit for maximum model size that can be loaded": "自行设置可加载模型的最大内存限制",
  "Memory Limit:": "内存限制：",
  "Enable model load configuration support in presets": "在预设中启用模型加载配置支持",
  "Auto-delete least recently used Runtime Extension Packs": "自动删除最近最少使用的运行时扩展包",
  "Auto-update selected Runtime Extension Packs": "自动更新选中的运行时扩展包",
  "Use LM Studio's Hugging Face Proxy": "使用 LM Studio 的 Hugging Face 代理",
  "When applicable, separate `reasoning_content` and `content` in API responses": "在 API 响应中分离 `reasoning_content` 和 `content`（如适用）",
  "Presets: Show confirmation dialog when committing new fields to the preset": "预设：将新字段提交到预设时显示确认对话框",
  "This is useful if you want to prevent accidentally adding new fields to presets": "如果你不想意外向预设添加新字段，这会很有帮助。",
  "Enable Local LLM Service": "启用本地 LLM 服务",
  "Use LM Studio's LLM server without having to keep the LM Studio application open": "无需保持 LM Studio 应用打开，即可使用 LM Studio 的 LLM 服务器",
  "Expand configs on click rather than hover": "点击时展开配置，而不是悬停时展开",
  "Copy Model Download Link": "复制模型下载链接",
  "No matches": "没有匹配项",
  "Incompatible": "不兼容",
  "Compatible": "兼容",
  "Public": "公开",
  "Private": "私有",
  "Yes": "是",
  "No": "否",
  "Go": "前往",
  "Proceed...": "继续…",
  "Proceed": "继续",
  "In progress...": "进行中…",
  "Failed": "失败",
  "Pending": "待处理",
  "Done!": "完成！",
  "Done": "完成",
  "Discover": "发现",
  "Runtime": "运行时",
  "Settings": "设置",
  "General": "常规",
  "User": "用户",
  "Clear All": "全部清除",
  "Balanced": "平衡",
  "Beta": "测试版",
  "KV Cache Quantization": "KV 缓存量化",
  "Number of bits that the KV cache should be quantized to": "KV 缓存量化使用的位数",
  "Limits the next token to one of the top-k most probable tokens. Acts similarly to temperature": "将下一个 Token 限制为概率最高的 k 个 Token 之一，作用类似于温度。",
  "Model Server": "模型服务器",
  "Library": "模型库",
  "Model Search": "模型搜索",
  "Update available": "有可用更新",
  "Expanded navigation. Press Enter or Space to collapse the sidebar.": "导航栏已展开。按 Enter 或空格键折叠侧边栏。",
  "Developer Docs": "开发者文档",
  "Download update": "下载更新",
  "Installed": "已安装",
  "Updates channel": "更新渠道",
  "User Interface": "界面",
  "General Settings": "常规设置",
  "Open downloads pane when starting a new model download": "开始下载新模型时打开下载面板",
  "Always open full model loader panel": "始终打开完整模型加载面板",
  "Skip the quick picker and open the full model loader instead.": "跳过快速选择器，直接打开完整模型加载器。",
  "Preset confirmation": "预设确认",
  "Display a confirmation dialog before saving new fields to the preset.": "在将新字段保存到预设前显示确认对话框。",
  "Model downloads and indexing location": "模型下载和索引位置",
  "App Info": "应用信息",
  "Open app logs": "打开应用日志",
  "Open": "打开",
  "App home directory": "应用主目录",
  "Report bug or send feedback": "报告问题或发送反馈",
  "Open in browser ↗": "在浏览器中打开 ↗",
  "Made by Element Labs Inc in New York": "由 Element Labs Inc 在纽约打造",
  "Close": "关闭",
  "Copy": "复制",
  "Edit": "编辑",
  "Search": "搜索",
  "Refresh": "刷新",
  "More": "更多",
  "Previous": "上一步",
  "Confirm": "确认",
  "Apply": "应用",
  "Help": "帮助",
  "About": "关于",
  "Version": "版本",
  "Status": "状态",
  "Type": "类型",
  "Path": "路径",
  "Details": "详情",
  "Show more": "显示更多",
  "Show less": "收起",
  "Learn more": "了解更多",
  "Rename": "重命名",
  "Pin": "固定",
  "What is this?": "这是什么？",
  "Overview": "概览",
  "Quickstart": "快速开始",
  "Stateful Chats": "有状态聊天",
  "Streaming events": "流式事件",
  "Chat with a model": "与模型对话",
  "List your models": "列出你的模型",
  "Unload a model": "卸载模型",
  "Get download status": "获取下载状态",
  "OpenAI Compatibility": "OpenAI 兼容性",
  "OPENAI COMPATIBILITY": "OPENAI 兼容性",
  "Chat Completions": "聊天补全",
  "Completions (Legacy)": "补全（旧版）",
  "Decisions": "决策",
  "Embeddings": "嵌入",
  "List Models": "列出模型",
  "Responses": "响应",
  "Tools and Function Calling": "工具与函数调用",
  "Anthropic Compatibility": "Anthropic 兼容性",
  "ANTHROPIC COMPATIBILITY": "Anthropic 兼容性",
  "Messages": "消息",
  "Jev Compatibility": "Jev 兼容性",
  "JEV COMPATIBILITY": "Jev 兼容性",
  "Decisions (System One)": "决策（System One）",
  "Status:": "状态：",
  "Running": "运行中",
  "Server Settings": "服务器设置",
  "Reachable at:": "访问地址：",
  "Loaded Models": "已加载的模型",
  "Use LM Studio from other apps or from your code.": "在其他应用或代码中使用 LM Studio。",
  "Press": "按",
  "to load a model": "加载模型",
  "NEW": "新",
  "OpenAI-compatible": "OpenAI 兼容",
  "Server Logs": "服务器日志",
  "Server stopped.": "服务器已停止。",
  "Server started.": "服务器已启动。",
  "Main navigation": "主导航",
  "Chat Style": "聊天样式",
  "Show tab strip scrollbar": "显示标签栏滚动条",
  "Font Weight": "字体粗细",
  "Normal": "常规",
  "Show Gen Info": "显示生成信息",
  "Last message only": "仅最后一条消息",
  "Scroll message to top on send": "发送时将消息滚动到顶部",
  "Auto-latch onto generating message": "自动跟随正在生成的消息",
  "Chat messages style": "聊天消息样式",
  "Bubble": "气泡",
  "Block": "块式",
  "Show reasoning block vignette": "显示推理块渐隐效果",
  "Reset onboarding dialogs": "重置新手引导对话框",
  "Reset all": "全部重置",
  "LM Link Sidebar Button Popover": "LM Link 侧边栏按钮弹出框",
  "Developer Mode": "开发者模式",
  "Developer mode": "开发者模式",
  "Shows advanced controls and settings.": "显示高级控件和设置。",
  "ON": "开",
  "On-Demand Loading and Model TTL": "按需加载与模型 TTL",
  "JIT models auto-evict": "自动淘汰 JIT 模型",
  "Runtime Settings": "运行时设置",
  "Use LM Studio Engine Protocol": "使用 LM Studio 引擎协议",
  "Supported for Llama.cpp. Uses the new integration architecture to enable more frequent engine updates.": "适用于 Llama.cpp。使用新的集成架构，让引擎能够更频繁地更新。",
  "Llama.cpp Engine Log Level": "Llama.cpp 引擎日志级别",
  "Controls the log level of supported runtime engines. Applies after loading or reloading a model.": "控制受支持运行时引擎的日志级别，在加载或重新加载模型后生效。",
  "Info (default)": "信息（默认）",
  "Update channel for engine and other runtime updates": "引擎和其他运行时更新的更新渠道",
  "Experimental Settings": "实验性设置",
  "Show Resource Consumption Widget": "显示资源占用小组件",
  "Display CPU/RAM usage in the app sidebar footer": "在应用侧边栏底部显示 CPU/内存占用",
  "Allow only one new empty chat": "仅允许一个新空白聊天",
  "Allow at most one unsaved new chat tab at a time": "同一时间最多允许一个未保存的新聊天标签",
  "Move deleted chats and folders to Trash": "将已删除的聊天和文件夹移到回收站",
  "Chats and folders you delete will be force deleted and cannot be recovered.": "你删除的聊天和文件夹将被彻底删除，无法恢复。",
  "Show token count in chat listings": "在聊天列表中显示 Token 数",
  "Double click chat/folder renames": "双击聊天/文件夹即可重命名",
  "Sidebar sort": "侧边栏排序",
  "Date created": "创建日期",
  "Asc": "升序",
  "Desc": "降序",
  "Conversation Auto-Naming": "对话自动命名",
  "Image Input": "图片输入",
  "Never exceed": "永远不超过",
  "Resize images such that the longest edge is no larger than the value above. Proportions are maintained.": "调整图片大小，使最长边不超过上面的数值，并保持比例。",
  "Default Context Length": "默认上下文长度",
  "Custom value": "自定义值",
  "Model maximum": "模型最大值",
  "Model Loading Guardrails": "模型加载保护",
  "Bypass Memory Load Warnings": "忽略内存加载警告",
  "Load Anyway": "仍然加载",
  "Bypass system checks to force-load models even when resources are insufficient.": "绕过系统检查，即使资源不足也强制加载模型。",
  "Requires holding Alt/Option": "需要按住 Alt/Option",
  "Only loads when manually confirmed with Alt/Option.": "仅在使用 Alt/Option 手动确认时加载。",
  "No restriction (not recommended)": "无限制（不推荐）",
  "Always allows loading, even if it may cause instability or crashes.": "始终允许加载，即使可能导致不稳定或崩溃。",
  "Tools you allow to run without confirmation will appear here": "你允许无需确认即可运行的工具会显示在这里",
  "Sign in required": "需要登录",
  "Please sign in to your LM Studio account to use LM Link.": "请登录你的 LM Studio 账号以使用 LM Link。",
  "Sign in": "登录",
  "Runtime Selections": "运行时选择",
  "Runtime updates channel": "运行时更新渠道",
  "Engines & Frameworks": "引擎与框架",
  "Compatible only": "仅兼容项",
  "All types": "所有类型",
  "CPU-only llama.cpp engine": "仅 CPU 的 llama.cpp 引擎",
  "Nvidia CUDA 12.8 accelerated llama.cpp engine": "Nvidia CUDA 12.8 加速的 llama.cpp 引擎",
  "Nvidia CUDA accelerated llama.cpp engine": "Nvidia CUDA 加速的 llama.cpp 引擎",
  "Vulkan accelerated llama.cpp engine": "Vulkan 加速的 llama.cpp 引擎",
  "Chat history renderer and parser from OpenAI": "来自 OpenAI 的聊天历史渲染器和解析器",
  "Nvidia CUDA 13.2 accelerated llama.cpp engine": "Nvidia CUDA 13.2 加速的 llama.cpp 引擎",
  "DOCX and PPTX preview support": "支持 DOCX 和 PPTX 预览",
  "Latest version": "最新版本",
  "Update": "更新",
  "Copy Info": "复制信息",
  "Community": "社区",
  "Memory Capacity": "内存容量",
  "GPUs": "GPU",
  "Open in new window": "在新窗口中打开",
  "Resource Monitor": "资源监视器",
  "Guardrails": "加载保护",
  "Publish to the LM Studio Hub": "发布到 LM Studio Hub",
  "Create an account to publish projects and join organizations.": "创建账号以发布项目并加入组织。",
  "Read the docs about preset publishing": "阅读关于预设发布的文档",
  "Send a message to the model...": "向模型发送消息…",
  "Model Parameters": "模型参数",
  "Preset": "预设",
  "View All": "查看全部",
  "LLMs": "LLM",
  "Text Embedding": "文本嵌入",
  "Decision Models": "决策模型",
  "Drafters": "草稿模型",
  "Customized": "已自定义",
  "Use in New Chat": "在新聊天中使用",
  "Model Information": "模型信息",
  "Model": "模型",
  "File": "文件",
  "Format": "格式",
  "Quantization": "量化",
  "Domain": "领域",
  "Size on disk": "磁盘占用",
  "Domain Control": "领域控制",
  "Override Domain Type": "覆盖领域类型",
  "No Override": "不覆盖",
  "Inference": "推理",
  "Info": "信息",
  "FORMAT": "格式",
  "HARDWARE": "硬件",
  "Fits on this device": "适合此设备",
  "Staff picks": "编辑推荐",
  "Staff Pick": "编辑推荐",
  "Last updated:": "最后更新：",
  "PARAMS": "参数量",
  "ARCH": "架构",
  "DOMAIN": "领域",
  "CAPABILITIES": "能力",
  "Vision": "视觉",
  "Download Options": "下载选项",
  "Loading options...": "正在加载选项…",
  "Resolving model details": "正在解析模型详情",
  "Integrations": "集成",
  "System": "系统",
  "Hardware": "硬件",
  "Signed out": "未登录",
  "Reasoning": "推理",
  "Capabilities": "能力",
  "Route Hugging Face downloads through LM Studio’s proxy for improved reliability and compatibility.": "通过 LM Studio 的代理路由 Hugging Face 下载，以提高可靠性和兼容性。",
  "L to load a model": "L 加载模型",
  "App Settings (Ctrl + ,)": "应用设置 (Ctrl + ,)",
  "Architecture": "架构",
  "RAM": "内存",
  "VRAM": "显存",
  "VRAM Capacity:": "显存容量：",
  "RAM + VRAM": "内存 + 显存",
  "detected": "已检测到",
  "with CUDA": "支持 CUDA",
  "• deviceId:": "• 设备 ID："
};
  var RULES = [
  [
    "^Thought for (\\d+(?:\\.\\d+)?) seconds?$",
    "",
    "已思考 $1 秒"
  ],
  [
    "^Thought for (\\d+(?:\\.\\d+)?) minutes?$",
    "",
    "已思考 $1 分钟"
  ],
  [
    "^(\\d+) seconds? ago$",
    "",
    "$1 秒前"
  ],
  [
    "^(\\d+) minutes? ago$",
    "",
    "$1 分钟前"
  ],
  [
    "^(\\d+) hours? ago$",
    "",
    "$1 小时前"
  ],
  [
    "^(\\d+) days? ago$",
    "",
    "$1 天前"
  ],
  [
    "^(\\d+) months? ago$",
    "",
    "$1 个月前"
  ],
  [
    "^just now$",
    "i",
    "刚刚"
  ],
  [
    "^(\\d+) GPU detected with CUDA$",
    "",
    "检测到 $1 个支持 CUDA 的 GPU"
  ],
  [
    "^VRAM Capacity: (.+)$",
    "",
    "显存容量：$1"
  ],
  [
    "^Staff picks up to (.+)$",
    "",
    "编辑推荐（最高 $1）"
  ],
  [
    "^More from (.+)$",
    "",
    "更多来自 $1"
  ]
].map(function (r) {
    return { re: new RegExp(r[0], r[1]), to: r[2] };
  });

  // 这些区域里的文字属于代码、日志或用户内容，一律不翻译
  var SKIP_SUBTREE = 'script,style,noscript,pre,code,textarea,[contenteditable="true"],[contenteditable=""],.monaco-editor,.cm-editor,svg,canvas,math,[translate="no"],[data-zh-no-translate]';
  var SKIP_ATTR = 'script,style,noscript,pre,code,.monaco-editor,.cm-editor,svg,canvas,math,[translate="no"],[data-zh-no-translate]';
  var ATTRS = ['placeholder', 'title', 'aria-label', 'aria-description'];
  var ATTR_SELECTOR = ATTRS.map(function (a) { return '[' + a + ']'; }).join(',');

  var state = { active: false, applying: false };
  var textState = new WeakMap();
  var attrState = new WeakMap();
  var trackedText = new Set();
  var trackedAttrs = new Set();
  var observer = null;

  function translateValue(raw) {
    if (!raw) return null;
    var s = String(raw).trim();
    if (!s || s.length > 400) return null;
    if (!/[A-Za-z]/.test(s)) return null;
    if (/[\u4e00-\u9fff]/.test(s)) return null;
    var hit = Object.prototype.hasOwnProperty.call(MAP, s) ? MAP[s] : null;
    if (!hit) {
      for (var i = 0; i < RULES.length; i++) {
        if (RULES[i].re.test(s)) { hit = s.replace(RULES[i].re, RULES[i].to); break; }
      }
    }
    if (!hit || hit === s) return null;
    return hit;
  }

  function inMarkdownContent(el) {
    var md = el.closest ? el.closest('.markdown-body') : null;
    if (!md) return false;
    // 按钮/导航/侧边栏里的 markdown-body 只是排版样式（例如 REST API 文档侧边栏），允许翻译
    return !md.closest('button,nav,aside,[role="navigation"]');
  }
  function skipTextEl(el) {
    if (!el || typeof el.closest !== 'function') return true;
    if (el.closest(SKIP_SUBTREE)) return true;
    return inMarkdownContent(el);
  }
  function skipAttrEl(el) {
    if (!el || typeof el.closest !== 'function') return true;
    if (el.closest(SKIP_ATTR)) return true;
    return inMarkdownContent(el);
  }

  function applyText(node) {
    if (!node || node.nodeType !== 3) return;
    var el = node.parentElement;
    if (skipTextEl(el)) return;
    var raw = node.nodeValue;
    if (!raw) return;
    var st = textState.get(node);
    if (st && raw === st.applied) return;
    var zh = translateValue(raw);
    if (!zh) {
      if (st) { textState.delete(node); trackedText.delete(node); }
      return;
    }
    var trimmed = raw.trim();
    var idx = raw.indexOf(trimmed);
    var next = idx >= 0 ? raw.slice(0, idx) + zh + raw.slice(idx + trimmed.length) : zh;
    if (next === raw) return;
    textState.set(node, { original: raw, applied: next });
    trackedText.add(node);
    node.nodeValue = next;
  }

  function applyAttr(el, name) {
    if (!el || el.nodeType !== 1) return;
    if (skipAttrEl(el)) return;
    var raw = el.getAttribute(name);
    if (!raw) return;
    var per = attrState.get(el);
    var st = per && per.get(name);
    if (st && raw === st.applied) return;
    var zh = translateValue(raw);
    if (!zh) {
      if (per) { per.delete(name); if (per.size === 0) { attrState.delete(el); trackedAttrs.delete(el); } }
      return;
    }
    var trimmed = raw.trim();
    var idx = raw.indexOf(trimmed);
    var next = idx >= 0 ? raw.slice(0, idx) + zh + raw.slice(idx + trimmed.length) : zh;
    if (next === raw) return;
    if (!per) { per = new Map(); attrState.set(el, per); }
    per.set(name, { original: raw, applied: next });
    trackedAttrs.add(el);
    el.setAttribute(name, next);
  }

  function scanText(root) {
    if (!root) return;
    if (root.nodeType === 3) { applyText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1 && skipTextEl(root)) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = walker.nextNode())) {
      if (n.parentElement && skipTextEl(n.parentElement)) continue;
      applyText(n);
    }
  }

  function scanAttrs(root) {
    if (!root) return;
    if (root.nodeType !== 1) return;
    if (skipAttrEl(root)) return;
    for (var i = 0; i < ATTRS.length; i++) {
      if (root.hasAttribute(ATTRS[i])) applyAttr(root, ATTRS[i]);
    }
    var list = root.querySelectorAll(ATTR_SELECTOR);
    for (var j = 0; j < list.length; j++) {
      var el = list[j];
      if (skipAttrEl(el)) continue;
      for (var k = 0; k < ATTRS.length; k++) {
        if (el.hasAttribute(ATTRS[k])) applyAttr(el, ATTRS[k]);
      }
    }
  }

  function scanAll() {
    if (!document.body) return;
    scanText(document.body);
    scanAttrs(document.body);
  }

  function pruneTracked() {
    if (trackedText.size > 6000) {
      trackedText.forEach(function (node) { if (!node.isConnected) { textState.delete(node); trackedText.delete(node); } });
    }
    if (trackedAttrs.size > 3000) {
      trackedAttrs.forEach(function (el) { if (!el.isConnected) { attrState.delete(el); trackedAttrs.delete(el); } });
    }
  }

  function restoreAll() {
    trackedText.forEach(function (node) {
      var st = textState.get(node);
      if (!st) return;
      if (node.isConnected && node.nodeValue === st.applied) node.nodeValue = st.original;
      textState.delete(node);
    });
    trackedText.clear();
    trackedAttrs.forEach(function (el) {
      var per = attrState.get(el);
      if (!per) return;
      per.forEach(function (st, name) {
        if (el.isConnected && el.getAttribute(name) === st.applied) el.setAttribute(name, st.original);
      });
      attrState.delete(el);
    });
    trackedAttrs.clear();
  }

  function observe() {
    if (!observer || !document.documentElement) return;
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['lang'].concat(ATTRS)
    });
  }

  function runPaused(fn) {
    if (state.applying) { fn(); return; }
    state.applying = true;
    if (observer) observer.disconnect();
    try { fn(); } finally {
      if (observer) { observer.takeRecords(); observe(); }
      state.applying = false;
    }
  }

  function shouldBeActive() {
    var lang = (document.documentElement && document.documentElement.getAttribute('lang')) || '';
    return /^zh(?:[-_]|$)/i.test(lang);
  }

  function setActive(on) {
    if (on === state.active) return;
    if (on) {
      state.active = true;
      runPaused(scanAll);
    } else {
      state.active = false;
      runPaused(restoreAll);
    }
  }

  function handleMutations(records) {
    if (state.applying) return;
    var want = shouldBeActive();
    if (want !== state.active) { setActive(want); return; }
    if (!state.active) return;

    var textTargets = [];
    var roots = [];
    var attrTargets = [];
    for (var i = 0; i < records.length; i++) {
      var rec = records[i];
      if (rec.type === 'characterData') {
        textTargets.push(rec.target);
      } else if (rec.type === 'childList') {
        for (var j = 0; j < rec.addedNodes.length; j++) {
          var node = rec.addedNodes[j];
          if (node.nodeType === 3 || node.nodeType === 1) roots.push(node);
        }
      } else if (rec.type === 'attributes') {
        if (ATTRS.indexOf(rec.attributeName) >= 0) attrTargets.push([rec.target, rec.attributeName]);
      }
    }
    if (!roots.length && !textTargets.length && !attrTargets.length) return;
    runPaused(function () {
      for (var r = 0; r < roots.length; r++) {
        scanText(roots[r]);
        scanAttrs(roots[r]);
      }
      for (var t = 0; t < textTargets.length; t++) applyText(textTargets[t]);
      for (var a = 0; a < attrTargets.length; a++) applyAttr(attrTargets[a][0], attrTargets[a][1]);
      pruneTracked();
    });
  }

  observer = new MutationObserver(handleMutations);
  observe();
  if (shouldBeActive()) setActive(true);
  window.__lmStudioZhDomPatch = {
    mapSize: Object.keys(MAP).length,
    rescan: function () { if (state.active) runPaused(scanAll); }
  };
})();
