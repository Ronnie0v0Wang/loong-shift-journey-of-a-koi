# KOI SHIFT 模块开发手册

修改 `src/` 中的源码，再运行 `python3 scripts/build.py`，生成仓库根目录可直接打开的五关 HTML。

> [!TIP]
> 调方向盘从 `ui/direction-pad.*` 入手。调冬关从 `levels/winter.js` 入手。改共用碰撞才需要编辑 `engine/physics.js`。

```text
src/
  levels/                一关一文件，声明地图、目标、机制、剧情和提示
  assets/sprites.js      按素材 ID 选择 SVG
  engine/board-layout.js 把坐标数据加载为独立的棋盘状态
  engine/grid.js         选择、位移、边界、法术与棋盘状态
  engine/physics.js      按作用双方的类型分派互动
  engine/chapter-mechanics.js
                          关卡可配置的石槽、龙门、涡旋和拼阵
  ui/direction-pad.*     方向盘模板、样式和交互
  ui/game.css            共用界面样式
  shell.html             页面外壳和组件插槽
scripts/build.py         单文件组装与发布模式
```

## 关卡的输入

坐标从零开始，以「行、列」为序。省略的格子是空水。下面的地图有 4 行 7 列，一个落石和一个缺口。

```js
board: {
  rows: 4,
  cols: 7,
  tiles: [
    [1, 2, { entity: { type: 'boulder' } }],
    [3, 6, { terrain: 'void' }]
  ]
}
```

| 字段 | 输入 |
|---|---|
| `board`、`target` | 分别声明初始棋盘和目标图。`target: null` 用于不比对整张图的关卡。 |
| `mechanics` | 传入关卡机制，例如 `StageMechanics.winterVortex({ landing: [0,1], socket: [1,1] })`。关卡提供坐标，共用机制提供行为。 |
| `initialBpmIndex`、`defaultSelected` | 节拍与初始选区。 |
| `view` | 可选的目标标题和方向盘位置。 |
| `hint`、`hintSteps` | 观察线索、下一层方向和完整解法。 |
| `isComplete`、`next` | 特殊目标判断及下一关的 key。 |

`void` 保留布局中的缺口，棋子不能移动或推入，玩家也不能选中它。地图加载时会校验尺寸、越界、重复坐标和未知素材。注册新关卡时，在 `levels/registry.js` 及构建文件顺序中加入该文件。

## 素材和作用机制

`SpriteCatalog.render(piece, context)` 只返回 SVG。缺省按 `piece.type` 取素材，`piece.sprite` 可以单独覆写外观。例如带有 `type: 'boulder', sprite: 'lotus'` 的棋子保留石头的物理作用，外观用莲花。新增素材在 `assets/sprites.js` 的目录中增加一个 `id(piece, context)` 函数。

`PiecePhysics.resolve(input)` 按 `移动者类型:目标类型` 分派作用。例如 `koi:bait` 表示进食，`koi:boulder` 表示推石。同一操作可以注册多个方向的配对，例如墨池移向珍珠、珍珠移向墨池。关卡也能通过 `mechanics.collisions` 增加或覆写单个配对。处理函数收到的是本次动作的棋盘副本，可提交事件和移动结果，或返回阻挡原因。渲染由控制层处理。

## 编译和验收

1. 在仓库根目录运行 `python3 scripts/build.py`。
2. 用浏览器打开生成的 HTML，加 `?stage=winter` 独立测试冬关，或加 `?stage=workshop` 打开带缺口的 4×7 测试关。
3. 运行 `python3 scripts/build.py --check`，确认试玩文件和源码一致。需要关闭开发入口时，运行 `python3 scripts/build.py --release --output /tmp/koi-release.html`，开发构建保持可用。

目录映射到内容单元，窄范围模板承接可复用组件，发布组装由独立入口负责。这些约定参考了 Hugo 和 OINK 的内容组织、引用和局部模板。游戏保留单文件分发。 [OINK 技能官方源码](https://github.com/pgsty/oink.pgsty.com/blob/main/static/skill.zh.md) · [内容组织](https://oink.pgsty.com/zh/docs/write/organize/) · [可复用片段](https://oink.pgsty.com/zh/docs/components/include/)
