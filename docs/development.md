# KOI SHIFT · 开发指南

| 目录 | 职责 |
| --- | --- |
| `src/levels/voxel/` | 关卡布局、剧情、回放解法和顺序 |
| `src/engine/voxel-pond.js` | 投影、游动、寻路、拧层和水流 |
| `src/ui/voxel/` | 渲染、样式与开发者回放 |
| `src/beyond-stone/` | 游戏控制、音效和页面入口 |

```sh
python3 scripts/build.py
python3 scripts/build.py --beyond-stone
python3 scripts/build.py --middle-gate
python3 scripts/build.py --check
```

主入口从下门开始，过关后接中门。独立入口可直接测试中门。开发者回放按当前关卡加载，能逐步查看棋盘状态并恢复原试玩进度。用 `--release` 构建时隐藏回放入口。

实现上门时，在关卡目录新增定义，再接入 registry。优先复用引擎中的投影、水流、游动与跃门规则。验证正常通关、错误方向后的恢复，以及桌面与触屏操作。

## 锦鲤素材

[锦鲤素材页](../prototypes/koi-sprites.html)包含四种状态的 Canvas 绘制代码，可离线打开。四种状态沿用原版红帽、鱼身和斗鸡眼，额心都保留朱砂月牙。下门加金鳞，中门延长龙须，真结局褪去部分金光。
