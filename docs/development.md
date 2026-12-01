# KOI SHIFT · 开发指南

| 目录 | 职责 |
| --- | --- |
| `src/levels/voxel/` | 关卡布局、剧情、回放解法和顺序 |
| `src/engine/voxel-pond.js` | 投影、游动、寻路、拧层和水流 |
| `src/ui/voxel/` | 渲染与样式 |
| `src/beyond-stone/` | 游戏控制、音效和页面入口 |

```sh
python3 scripts/build.py
python3 scripts/build.py --beyond-stone
python3 scripts/build.py --middle-gate
python3 scripts/build.py --check
```

主入口从下门开始，过关后接中门。独立入口可直接测试中门。一周目通关下门、中门、上门后，从上门的 Time Gate 返回下门才解锁 Look beneath。解锁状态保存在当前浏览器。测试 Color Shift 时，可在二周目分别在吃鱼前后对照龙尾。

三份上传 HTML 的关卡数据拆到 `src/levels/voxel/`。上门的开门、认亲和击断光柱状态由共用引擎控制，结局动画由 UI 绘制。

## 锦鲤素材

[锦鲤素材页](../prototypes/koi-sprites.html)包含四种状态的 Canvas 绘制代码，可离线打开。四种状态沿用原版红帽、鱼身和斗鸡眼，额心都保留朱砂月牙。下门加金鳞，中门延长龙须，真结局褪去部分金光。

## 素材与关卡分开调试

两份素材库来自参考 HTML，绘制代码分别保存在 `src/assets/voxel-characters.js` 和 `src/assets/voxel-props.js`。素材陈列页和游戏由构建脚本嵌入同一份代码，均可离线打开。

```sh
python3 scripts/build.py --assets characters
python3 scripts/build.py --assets props
python3 scripts/build.py --stage middle
```

[角色陈列页](../prototypes/koi-sprites.html)包含四种锦鲤和五种 Loong／蛇状态。[道具陈列页](../prototypes/voxel-props.html)包含荷花、龙丹、鳞、爪、门、岩块和激流。两页均可独立旋转视角、切换 2D，便于检查一个素材的显示效果。

关卡可以在定义中配置 `art.youngKoi`、`art.grownKoi`、`art.gate` 和 `art.props`。例如，`art: { props: [{type:'pearl', variant:'jade', x:2, y:2, z:1}] }` 会把玉丹画在指定坐标。装饰只参与渲染，碰撞和规则由关卡棋盘定义。角色状态与道具参数可直接在陈列页查看。

新增关卡时，在 `src/levels/voxel/` 下创建关卡文件，并在 registry 登记关卡及文件路径。然后用 `--stage 关卡键名` 生成其独立入口。上门可用 `--stage upper` 单独调试。

用 `python3 scripts/build.py --stage middle --return-journey` 生成[二周目中门](../prototypes/middle-gate-return.html)。这个独立入口直接加载中门的二周目布局，普通主入口仍由时空之门解锁。验证流程为在 +Z 选择 FIT、放置断爪、乘流拧层并越门。

用 `python3 scripts/build.py --stage upper --return-journey` 生成[二周目上门](../prototypes/upper-gate-return.html)，可独立验证翻底和 HIT。独立入口使用临时调试状态，通关三门并进入时空之门才会写入正式解锁。
