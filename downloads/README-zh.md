# 极限竞速：地平线6 — GTX 10 系（Pascal）阳光/动态阴影修复（免改游戏目录版）

适用：Windows 10/11 x64，NVIDIA GTX 10 系（Pascal，如 GTX 1050 Ti / 1060 / 1070 / 1080 / 1080 Ti）。
本机实测环境：GTX 1050 Ti，驱动 32.0.15.8266，Windows 10 19043；Steam 版《Forza Horizon 6》（forzahorizon6.exe 6.483.970.0）。

> 工具全部在 `G:\Downloads\-7\FH6-Pascal-Fix` 内运行，**不会新增、修改或删除**
> `E:\Steam\steamapps\common\ForzaHorizon6` 里的任何文件。不用时删掉本文件夹即可。

---

## 1. 问题原因

游戏里有一批像素着色器读取 `SV_ShadingRate`（可变速率着色 VRS 的输入），集中在阴影遮罩 / 阴影衰减（`ImageProcessor_ShadowMask*`，26 个变体）。Pascal（GTX 10 系）硬件不支持 VRS，这些着色器无法按预期执行，导致阳光直射光和动态阴影整体缺失，画面永远像阴天。

修复来自社区项目 [Juranec/fh6-pascal-shadows-fix](https://github.com/Juranec/fh6-pascal-shadows-fix)：在游戏创建渲染管线时，把这些着色器里对 `SV_ShadingRate` 的读取改写为常量 1×1（无 VRS 的普通行为），其余渲染不变。

## 2. 工作方式（本版实测可用）

**不装进游戏目录**，而是用外置启动器：

1. `FH6PascalFix.exe` **正常启动** `forzahorizon6.exe`（无调试器、不改入口代码、不改 exe 文件）；
2. 进程刚起来、加载器一完成，启动器立即用远程线程把本文件夹的 `d3d12.dll`（修复代理）加载进游戏进程（约 0.1 秒），并把游戏对 `d3d12.dll` 的 4 个导入（`D3D12CreateDevice`、`D3D12GetDebugInterface`、`D3D12SerializeRootSignature`、`D3D12SerializeVersionedRootSignature`）改指向代理——只改游戏**进程内存**里的这 4 个指针，磁盘上的 exe 不变；
3. 之后启动器不再干预。代理在游戏内挂钩 `ID3D12Device` 的管线创建，遇到读取 `SV_ShadingRate` 的像素着色器，用 DirectX Shader Compiler 改写为 1×1 并交给驱动；改好的着色器缓存到本文件夹的 `d3d12_proxy_replace\`，下次直接复用。
4. 所有日志/缓存/配置都在本文件夹；游戏目录原封不动。

> 早期版本用过“调试器断点 + 改入口代码”的方式，实测会让游戏在 27 秒左右提前退出（并触发游戏/系统重写了自己的 exe，内容哈希仍与 Steam 清单完全一致）。现在这版改为“正常启动 + 秒注入”，实测游戏正常进入并持续运行，exe 时间戳都不再变化。

## 3. 文件说明

| 文件 | 作用 |
|---|---|
| `FH6PascalFix.exe` | 外置启动器（源码 `source\launcher\FH6PascalFixLauncher.cs`） |
| `FH6PascalFix.ini` | `GamePath=` 指向 `forzahorizon6.exe` |
| `d3d12.dll` | 阴影修复代理（上游 v0.1.0，MIT，见 `LICENSES-proxy.txt`） |
| `d3d12_proxy.ini` | 代理设置（保持默认：`AutoPatch=1` `Replace=1` `InstallHooks=1`） |
| `dxcompiler.dll`、`dxil.dll` | DirectX Shader Compiler 1.9.2609.5 x64（必须成对、用这个版本；旧版 1.8 会校验失败） |
| `d3d12_proxy_replace\` | 已改写好的着色器缓存（自动生成，可删，删后自动重建） |
| `d3d12_proxy.log` / `launcher.log` | 运行日志（每次启动重写） |
| `source\` | 启动器与代理源码 |

## 4. 用法

1. **先开着 Steam 并登录**（直接从 Steam 库里点“开始游戏”不会加载修复，必须双击本启动器）。
2. 双击 `FH6PascalFix.exe`。黑窗口显示 `proxy loaded`、`redirected : 4 D3D12 import(s)`、`game running` 后游戏启动；窗口等待游戏退出即可最小化（关黑窗口不会关游戏）。
3. 进游戏正常玩。首次遇到新阴影着色器会有一瞬间卡顿（改写+缓存），之后不再卡。
4. 游戏不在默认路径就改 `FH6PascalFix.ini` 的 `GamePath=`。
5. 退出后黑窗口打印汇总（`pipeline-creation hooks hit`、`shaders patched`、`shaders skipped`），按任意键关闭。

## 5. 确认生效

看本文件夹 `d3d12_proxy.log`：

```
d3d12_proxy init: real d3d12 ... installHooks=1 ... autoPatch=1 cachePatches=1
D3D12CreateDevice -> 0x00000000 (riid {189819f1-...})
device hooks installed (device ...)
first call: CreateGraphicsPipelineState
AutoPatch: DXC initialized from ...\dxcompiler.dll
AutoPatch: replaced 1 SV_ShadingRate load(s) with 1x1
pixel shader <hash> auto-patched and cached=1
pixel shader <hash> (39000 bytes) reads SV_ShadingRate; dumped=0, replacement FOUND
```

实测首启进到标题画面就命中了多个阴影遮罩着色器：`ImageProcessor_ShadowMask`（39000B）、`ImageProcessor_ShadowMaskDebug`（40484B）、`ShadowMaskAttenuation`（39012B）、`ShadowMaskAttenuationDebug`（40496B）、`ShadowMaskTemporal`（41468B）、`ShadowMaskTemporalDebug`（42588B）、`ShadowMaskAttenuationTemporal`（42640B）、`ShadowMaskAttenuationTemporalDebug`（41520B）等，逐条 `replaced …` / `replacement FOUND`。进入驾驶后随天气/画质还会再有更多（最多 26 个）。画面里的阳光/阴影恢复即生效。

## 6. 故障排查

| 现象 | 处理 |
|---|---|
| 报 `missing file` | 确认本文件夹里 `d3d12.dll`、`d3d12_proxy.ini`、`dxcompiler.dll`、`dxil.dll`、`FH6PascalFix.ini` 都在；看 `launcher.log` |
| 报 `the game is already running` | 先从 Steam 或任务管理器关闭游戏再启动 |
| 报 `injection failed` | 看 `launcher.log`；把日志发我。游戏目录未被动过，随时可从 Steam 正常启动 |
| 日志里 `AutoPatch skipped: ... DXIL validation/signing failed` | DXC 版本不对，必须用本包 1.9.2609.5 的 `dxcompiler.dll`+`dxil.dll` |
| 启动后无 `d3d12_proxy init` | 游戏没走代理（启动方式不对/被拦截）；保留 `launcher.log` 反馈 |
| 卡顿 | 首次改写着色器的一次性卡顿；删 `d3d12_proxy_replace\` 只会让它重建 |
| 杀软/火绒误报 | 启动器用远程线程加载 DLL，可能被 HIPS 拦；放行本文件夹或把 `FH6PascalFix.exe` 加入信任 |
| 卸载 | 关闭游戏后删除整个文件夹；游戏目录从未被改动 |

与任何 d3d12 代理/注入类 mod 一样，联机/反作弊风险自行评估。Steam 叠加层/时长统计可能不工作（游戏不是 Steam 直接拉起）。

## 7. 实测记录（GTX 1050 Ti / 582.66）

- 正常启动 + 秒注入版：游戏启动后持续运行（>60 秒、窗口响应正常，标题 `Forza Horizon 6`），`forzahorizon6.exe` 的最后写入时间保持 23:09:51 未变（没有再被重写）；
- 代理日志：`D3D12CreateDevice -> 0x00000000`（两次，游戏创建了两个设备）、vtable 10/44/47 全部挂钩、`first call: CreateGraphicsPipelineState`；
- 着色器改写：首次进入标题画面即命中 8 个以上 `ImageProcessor_ShadowMask*` 像素着色器，`AutoPatch: replaced 1 SV_ShadingRate load(s) with 1x1`、`replacement FOUND`，缓存写入 `d3d12_proxy_replace\`；
- 全量扫描游戏 `ShadersDXIL.zip`：2295 个着色器全部 SM 6.6；含 `SV_ShadingRate` 的 64 个中，26 个像素着色器可被本补丁规则命中（即全部阴影遮罩变体），其余为 hull/domain/vertex/debug，不读取该输入；
- 游戏 exe 与 Steam depot 清单（`2483191_8260642490601717688.manifest`）中 `forzahorizon6.exe` 的 SHA1 完全一致（`eeedb1b322ff5a1d10330bdf4f2b0097254ef507`），未被修改。

## 8. 来源与许可

- `d3d12.dll` / `source\proxy\`：Juranec/fh6-pascal-shadows-fix v0.1.0（MIT）。相关 fork：QuozPowa/fh6-pascal-shadows-fix。
- `dxcompiler.dll` / `dxil.dll`：Microsoft DirectXShaderCompiler 1.9.2609（NuGet `Microsoft.Direct3D.DXC` 1.9.2609.5，MIT）。
- 启动器：本机编写（C# / .NET Framework 4.x，Win32 P/Invoke）。


## 9. 性能优化（GTX 1050 Ti / 4GB 显存，2027-01 追加）

**为什么是 40-60 不稳**：补帧只是把基础帧乘 2。你的基础帧约 20-30，且 60Hz 显示器被 VSync 封在 60；基础帧在 30 上下抖动时，补帧输出就在 40-60 间波动。另外 4GB 显存跑 1080p 输出 + 补帧缓冲，容易爆显存（OptiScaler 旧日志里出现过 `Exceeded VRAM budget`）。所以要么让基础帧稳定 ≥30，要么放弃补帧换原生 50-60。

### 9.1 工具：FH6PerfTool.exe（改的是游戏用户配置，不动游戏目录）

游戏画质设置保存在 `%LOCALAPPDATA%\ForzaHorizon6\LocalStorage_Shared\ForzaUserConfigSelections\UserConfigSelections`（XML，**不在游戏目录**）。`FH6PerfTool.exe`（在本修复包目录）可一键应用性能预设并自动备份、可还原：

```
FH6PerfTool.exe status    查看当前画质选项与预设会改什么
FH6PerfTool.exe apply     备份原配置 -> 应用性能预设（需先完全退出游戏）
FH6PerfTool.exe restore   从最新备份还原
```

预设改动（只动明显吃 GPU/显存的效果，不碰分辨率、帧率、垂直同步、阴影质量）：
`UseDynamicOptimization 0→1`（开启动态优化，按负载自动降分辨率/质量，稳帧）、`SSGIQuality`、`SSRQuality`、`ReflectionQuality`、`VolumetricFogQuality`、`ParticlesSettings`、`LensEffects`、`MotionBlurAmount`：1→0。备份在 `config-backup\`，可随时还原。
（这些也可以在游戏内“视频/画质”菜单里手动改，效果一样。）

### 9.2 提升最大的几项（游戏内“视频/画质”菜单，手改即可）

1. **内部渲染分辨率**（最大头）：目前大约是 720p 渲染 → 1080p 输出。把上采样档位（画面里的 NVIDIA 技术/DLSS 档位，OptiScaler 会接管成 XeSS/FSR）从“质量/平衡”调到**“性能”或“超级性能”**（约 540p/360p 渲染 → 1080p 输出，GPU 负载可省 30-45%）；或把游戏分辨率降到 1600×900。输出仍 1080p，观感损失比其它选项小。
2. **动态优化（Dynamic Optimization）**：你现在是关的，打开后 GPU 吃紧时会自动降分辨率，帧时间更稳（FH6PerfTool apply 也会打开）。
3. 依次关低：**SSGI（屏幕空间全局光照）、SSR（屏幕空间反射）、反射质量、体积雾、粒子、镜头光晕、动态模糊**。你现在这几项都是 1，降到 0/关会明显减轻 GPU 负担。
4. **阴影质量保持 ≥ 低，夜间阴影关**（你已经是 0）。别把“阴影”整体关掉/最低到不生成阴影，否则又回到阴天观感、补丁白打。
5. 帧率与垂直同步：60Hz 屏 + 补帧，基础帧稳定 ≥30 后补帧输出就稳 60；如果基础帧只到 25 左右，可在游戏里把帧率上限设到 30（或 45），补帧×2 得到稳定的 60（或 90）。也可以试**关掉补帧**、动态优化开、原生 720p 跑 50-60，延迟更低更跟手；两种各试一次看你更喜欢哪种。
6. 4GB 显存：关掉浏览器/录屏/OBS/Steam 下载等；纹理/环境流送保持低；显示分辨率降一档也能省显存。

### 9.3 系统侧（不改游戏目录）

- NVIDIA 控制面板 → 管理 3D 设置 → 程序设置里选 forzahorizon6.exe：**电源管理模式=最高性能优先**；纹理过滤质量=高性能；线程优化可试开/关。
- Windows 电源计划=高性能/卓越性能；开启“硬件加速 GPU 计划”（设置→系统→显示→图形，需重启）；关闭“游戏栏/游戏 DVR/后台录制”。
- 启动器已自动把游戏进程优先级设为 HIGH（日志里会显示 `process priority: HIGH`）。后台程序（浏览器、火绒全盘扫描、Steam++ 等）尽量关掉。

> 注意：不要用“关闭英伟达驱动/降低驱动版本”之类偏方；也不要替换 OptiScaler.ini（在游戏目录里，按你的要求不动）；调 OptiScaler 设置用游戏内 Insert 呼出的覆盖层即可，但改完它会写回游戏目录的 OptiScaler.ini，要不要改由你决定。
