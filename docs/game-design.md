# KOI SHIFT · 三门关卡设计

## 故事

黄河下游的水一寸寸退去，芦苇的须根露在泥上。一尾小锦鲤栖身的苇湾快要干了。水里还映着山顶一团沉甸甸的雨云。它朝那团倒影游去，撞上了峡口的第一道瀑布。

下门的急流耗尽了小鱼的力气。换个角度，水面上的金字就能拼出 FISH，一条活生生的小鱼从字间落进池中。锦鲤进食，攒下足够强的一次摆尾，借接通的水道跃上瀑顶。中门的水很深，尾鳍再有力也会被暗流推回。锦鲤认出一片芦叶，眼看它从身边第二次漂过。它停在回旋的水里，随水转身，这一次和叶子一起出了峡谷。

上门的河在绝壁边戛然而止，云贴着最上方的石沿。下游盼的雨就在这里。锦鲤找到起跳的位置，玩家再次朝门游动，让鱼离开最后一格水。雷光燎过红色尾尖，身后那道金色弧线还在变长。它第一次在水面之上转身，已是一条 Loong。它把云带往下游，雨水渐渐漫过开场的芦根。

## 共用规则

在 3D 中拖动视角观察立方体，拧动青色切片会移动其中的水、字母和鱼，也会转动水流箭头。SHIFT 快门把棋盘压为俯视投影。水格共边即可相连，带箭头的水格只能沿箭头方向游出。字词按当前正交视角读取，连续字母可点选或划选。越门沿用游动输入，从起跳格朝门游即可起跳。

## 实时叙事台词

“首次”以当前关卡的本次尝试为单位。每次动作后的叙事反馈占用现有状态栏。玩家需要选落点、脱困或起跳时，操作提示保持可见。以下英文为游戏内短句。

| 关卡 | 台词出现的实际时机 | 英文台词 | 玩家此时能看到的事 |
| --- | --- | --- | --- |
| 下门 Lower Gate | 独立开局、接续开局或重试 | The reed roots lie bare. Our ancestor leaped the stone and became the sky. The little koi needs FISH to climb the falls. | 下游露出的芦根、急流和真实的字母块。 |
| 下门 | 首次成功放鱼 | A gold minnow splashes into the pool. | 金鱼已离开指针并落在选中的水格。单纯读出 FISH 时仍提示选择水格。 |
| 下门 | 首次吃到金鱼 | A golden scale drifts down—a blessing from above. | 锦鲤长出金鳞。与此同时，池底龙尾褪灰并缩短。二周目可用 Look beneath 前后对照。随后显示与当前桥接状态匹配的操作提示。 |
| 下门 | 成功越门 | You crossed the Lower Gate! A reed leaf spins in the pool above. | 落水后才引出下一段回流。 |
| 中门 Middle Gate | 开局 | The same reed leaf drifts past twice. The current is carrying it in circles. | 已长大的锦鲤、转回来的叶片、有出口方向的水格。 |
| 中门 | 尝试逆流离格受阻 | The current catches the koi by the tail. | 鱼留在原格。水面箭头指出还能朝哪个方向离开。 |
| 中门 | 鱼在可拧层上随层转动，转后确实有路抵达起跳岸 | The leaf slips out of the eddy toward the bank. | 叶片指出去向。空转或转错时给普通操作反馈。 |
| 中门 | 成功越门 | You crossed the Middle Gate! Thunder rolls beyond the last bend. | 越门后首次听到远雷。 |
| 上门 Upper Gate | 开局 | A cloud hangs low over the cliff. Somewhere below, the reed beds wait for rain. | 低云与绝壁，水道仍可回头观察。 |
| 上门 | 首次真正抵达起跳格 | Spray beads on the koi’s whiskers. Above the lip there is only sky. | 岸边的风把水雾往门上方吹，方向提示仍可用。 |
| 上门 | 成功跃过门 | Lightning brushes its red tail. A Loong rises into the cloud. | 玩家已触发成功跃门，这时才出现雷光与蜕变。 |
| 尾声 | 成功演出落定 | Far below, rain covers the reed roots again. | 龙尾保留红色尾尖，下方苇湾泛起雨环，完成开场承诺。 |

## 线索与重试

下门开场给出 FISH 这个需求，由玩家发现换视角后的字序。中门先让玩家看见回流，再由水面的箭头解释逆流碰壁的原因。上门等玩家踏上岸沿再把注意力引向天空。三关都可以停下来观察，剧情沿实际进度推进。提前接好桥、反向旋转或选错词时，屏幕反馈应指向此刻可执行的动作。

重试从该关开场恢复。重复造鱼和试错时，每次有效操作都保留可见结果。直接进入中门或上门时，开场短句独立说明眼前的处境。终局保留可回看的收束画面、尾声文字和重试入口；减少动态效果时用静态尾尖和雨环表达相同结局。

## 时空之门与二周目

一周目只能从水面观察。连续越过下门、中门、上门后，上门出现时空之门。玩家主动进入后返回下门，并解锁 Look beneath，得以翻看池底、对照 Color Shift 前后的先祖变化。独立试玩中门或上门可用于开发验证，时空之门仍要求三门的完整通关顺序。

## 三份关卡样稿的整合规则

下门保留 FISH、金鳞与池底龙尾。回程中门以 FIT 取得断爪、恢复水路，再随水层旋转抵达起跳石。上门先在正确投影中读出 SHIFT 开门，再沿水路起跳。首次越过三道门后可进入时空之门。回程上门可翻底认出朱砂月牙、读出 HIT 并击断光柱，进入江水结局。
