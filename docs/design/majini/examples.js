// 마진이 동작 예시. 하나가 장면 하나이고, draw(t)가 1920×1080 화면에 넣을 svg 조각을 돌려준다.
// 새 동작을 만들 때는 가장 비슷한 것을 복사해 이 목록에 더한다. demo.html과 render.mjs가 바로 읽는다.
(() => {
  const mix = (a, b, p) => a + (b - a) * p;
  const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const smooth = (p) => p * p * p * (p * (p * 6 - 15) + 10); // 처음과 끝에서 속도도 가속도도 0

  // 소품: 흰 카드와 글자. 마진이보다 눈에 띄지 않게 단순하게 둔다
  const card = (x, y, w, h, text = "") =>
    `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="22" fill="#fff" style="filter:drop-shadow(0 10px 24px rgb(34 66 120 / .12))"/>` +
    `<text x="${x}" y="${y + h / 2}" dominant-baseline="central" text-anchor="middle" font-size="38" font-weight="600" fill="#0C0D0F">${text}</text>`;

  // 여러 마리를 그릴 때는 그림자를 모두 깔고 몸을 얹는다. 그래야 그림자가 옆 친구 몸에 떨어지지 않는다
  const together = (list) => list.map((m) => m[0]).join("") + list.map((m) => m[1]).join("");

  const EXAMPLES = [
    {
      id: "five",
      title: "다섯이 함께",
      dur: 4,
      // ph를 다르게 줘서 깜빡임과 숨쉬기가 한꺼번에 일어나지 않게 한다
      draw: (t) =>
        together(["blue", "sky", "mint", "lime", "sand"].map((c, i) =>
          mgo(c, t, [{ t: -9, x: 240 + i * 360, y: 660, lv: 99 }], 250, { ph: i * 1.3 + 0.3, flip: i % 2 }))),
    },
    {
      id: "look",
      title: "움직이는 것 따라 보기",
      dur: 4.2,
      draw: (t) => {
        const dot = (t) => [960 + 620 * Math.sin(t * 1.5), 260 + 70 * Math.sin(t * 2.6)];
        const see = [[0, dot]]; // 각도를 적지 않고 대상을 넘긴다
        const [x, y] = dot(t);
        return (
          together([
            mgo("blue", t, [{ t: -9, x: 480, y: 760, lv: 99 }], 250, { see }),
            mgo("mint", t, [{ t: -9, x: 960, y: 760, lv: 99 }], 250, { see, ph: 2 }),
            mgo("sand", t, [{ t: -9, x: 1440, y: 760, lv: 99 }], 250, { see, ph: 4, flip: 1 }),
          ]) + `<circle cx="${x}" cy="${y}" r="16" fill="#0066FF"/>`
        );
      },
    },
    {
      id: "nod",
      title: "듣다가 끄덕이고 웃기",
      dur: 3.6,
      draw: (t) =>
        together([
          mgo("blue", t, [{ t: -9, x: 720, y: 700, lv: 99 }], 280, {
            see: [[0, [1180, 560]], [2.1, "cam"]],
            nod: [0.7, 1.3],
            smile: [[2.3, 1]],
          }),
        ]) + card(1240, 500, 420, 120, "교수님 말씀"),
    },
    {
      id: "sit",
      title: "뛰어올라 앉기",
      dur: 3.4,
      draw: (t) => {
        const path = [
          { t: -9, x: 520, y: 800, lv: 0.7 }, // 0.7초에 바닥을 떠나
          { t: 1.2, x: 960, y: 600, lv: 99 }, // 1.2초에 카드 위에 앉는다. 앉는 순간 눈을 감는 것은 자동
        ];
        const [shadow, body] = mgo("blue", t, path, 230, { see: [[0, [960, 560]], [1.7, "cam"]], nap: 0.45 });
        return shadow + card(960, 600, 520, 200, "오늘의 할 일") + body; // 카드를 사이에 끼워 그림자가 글자를 지나가지 않게 한다
      },
    },
    {
      id: "walk",
      title: "걸어와서 멈추기",
      dur: 3.6,
      draw: (t) =>
        together([
          mgo("sky", t, [{ t: -9, x: -160, y: 700, lv: 99, walk: [[0.1, 2.2, 960]] }], 250, {
            see: [[0, { a: [0.75, 0] }], [2.2, "cam"]],
            smile: [[2.7, 1]],
          }),
        ]),
    },
    {
      id: "push",
      title: "밀기",
      dur: 3.8,
      draw: (t) => {
        // 카드와 마진이가 같은 시간표(1.2~2.7초, 완급 .35/.10)를 쓴다. 그래야 손이 떨어지지 않는다
        const x = mix(800, 1300, trap(seg(t, 1.2, 2.7), 0.35, 0.1));
        const lime = mgo("lime", t, [{ t: -9, x: 120, y: 700, lv: 99, walk: [[0.2, 1.1, 490], [1.2, 2.7, 990, 0.35, 0.1]] }], 230, {
          see: [[0, { a: [0.8, 0.1] }], [2.9, "cam"]],
          lean: [[1.1, 0.2], [2.7, 0, 0.2]], // 미는 동안 앞으로 기운다
          smile: [[3.1, 1]],
        });
        return together([lime]) + card(x, 590, 400, 110, "12월 22일");
      },
    },
    {
      id: "carry",
      title: "머리에 이고 가기",
      dur: 3.6,
      draw: (t) => {
        const sky = mgo("sky", t, [{ t: -9, x: 380, y: 800, lv: 99, walk: [[0.3, 2.6, 1380]] }], 250, {
          see: [[0, { a: [0.75, -0.1] }], [2.8, "cam"]],
          tall: [[0, 0.93]], // 무게에 눌려 조금 낮아진다
        });
        // .x와 .top은 걸음의 출렁임까지 들어간 값이라 물건이 머리에서 뜨지 않는다
        return together([sky]) + card(sky.x, sky.top - 108, 520, 114, "정리한 문장");
      },
    },
    {
      id: "lift",
      title: "아래에서 들어 올리기",
      dur: 3.4,
      draw: (t) => {
        const mint = mgo("mint", t, [{ t: -9, x: 960, y: 800, lv: 99 }], 260, {
          see: [[0, { a: [0, -0.3] }], [2.2, "cam"]],
          tall: [[0, 0.8], [0.9, 0.74, 0.25], [1.15, 1.06, 0.45]], // 움츠렸다가 민다
          shut: [[0.95, 1.2]], // 힘줄 때 눈을 질끈
          smile: [[2.4, 1]],
        });
        return together([mint]) + card(960, mint.top - 108, 460, 114, "출처");
      },
    },
    {
      id: "peek",
      title: "뒤에서 빼꼼",
      dur: 4,
      draw: (t) => {
        // 카드 뒤에서 오르내린다. y를 t의 함수로 준다
        const y = (t) => 560 + 250 * (1 - 0.72 * smooth(seg(t, 0.5, 1.0)) + 0.4 * smooth(seg(t, 1.9, 2.2)) - 0.46 * smooth(seg(t, 2.5, 2.95)));
        const sand = mgo("sand", t, [{ t: -9, x: 1120, y, lv: 99 }], 250, {
          shadow: 0,
          see: [[0, [760, 620]], [1.5, [1120, 900]], [2.9, "cam"]],
          eyes: [[2.6, 1.15]],
          smile: [[3.3, 1]],
        });
        return sand[1] + card(960, 520, 900, 300, "참고문헌");
      },
    },
    {
      id: "slide",
      title: "미끄러져 들어오기",
      dur: 3,
      draw: (t) =>
        together([
          mgo("sand", t, [{ t: -9, x: 2080, y: 700, lv: 99, slide: 1, walk: [[0.1, 1.3, 960, 0.1, 0.6]] }], 250, {
            see: [[0, { a: [-0.8, 0] }], [1.4, "cam"]],
            shut: [[2, 2.5]],
          }),
        ]),
    },
    {
      id: "fly",
      title: "글자를 따라 날기",
      dur: 5,
      draw: (t) => {
        const text = [..."흩어진 기록을 모아, 다음 연구가 되도록"];
        const edge = text.reduce((list, c) => [...list, list.at(-1) + (c === " " || c === "," ? 20 : 54)], [520]); // 글자마다 왼쪽 끝 x
        const typed = (t) => Math.floor(text.length * seg(t, 0.6, 3.2));
        // 글자는 한 칸씩 뚝뚝 늘어난다. 거기에 바로 묶으면 마진이도 뚝뚝 끊기므로,
        // 같은 시간 동안 부드럽게 지나가는 선을 따로 만들어 따라가게 한다
        const x = (t) => mix(edge[0], edge.at(-1), smooth(seg(t, 0.4, 3.5))) + 500 * smooth(seg(t, 3.7, 5));
        const y = (t) => 420 - 46 * Math.sin(Math.PI * seg(t, 0.4, 3.5)) + 10 * Math.sin(t * 2.6) - 620 * smooth(seg(t, 3.6, 5));
        const letters = text.slice(0, typed(t)).map((c, i) => `<tspan x="${edge[i]}">${c}</tspan>`).join("");
        return (
          `<text y="620" font-size="58" font-weight="600" fill="#0C0D0F">${letters}</text>` +
          mgo("blue", t, [{ t: -9, fly: 1, x, y, gy: 700 }], 200, {
            see: [[0, (t) => [edge[typed(t)] + 40, 600]], [3.4, "cam"], [3.9, { a: [0.5, -0.3] }]],
            shadow: 0.6,
          }).join("")
        );
      },
    },
    {
      id: "spread",
      title: "한 점에서 나와 앉기",
      dur: 3.6,
      draw: (t) => {
        const seats = [["sky", -620], ["mint", -320], ["lime", 320], ["sand", 620]];
        const others = seats.map(([c, dx], i) => {
          const start = 0.2 + i * 0.05, end = 1.1 + i * 0.07, p = (t) => smooth(seg(t, start, end));
          const path = [
            { t: -9, fly: 1, x: (t) => 960 + dx * p(t), y: (t) => 700 - 190 * Math.sin(Math.PI * p(t)), gy: 700 },
            { t: end, x: 960 + dx, y: 700, lv: 99 }, // 날기가 끝나는 자리와 같은 자리에 앉는다
          ];
          return mgo(c, t, path, 220, { size: mix(120, 220, p(t)), op: seg(t, start, start + 0.12), ph: i * 1.3 + 1, flip: i % 2, see: [[0, "cam"], [1.9, [960, 560]], [2.8, "cam"]] });
        });
        const blue = mgo("blue", t, [{ t: -9, x: 960, y: 700, lv: 99 }], 270, { ph: 0.3, see: [[0, "cam"]], smile: [[2.2, 1]] });
        return together([...others, blue]);
      },
    },
  ];

  Object.assign(window, { EXAMPLES });
})();
