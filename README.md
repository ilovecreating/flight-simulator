# Симулятор полёта

Vue 3 + TypeScript + OpenLayers, архитектура — Feature-Sliced Design.

## Запуск

```bash
npm install
npm run dev
```

`http://localhost:5173`. «Загрузить маршрут» → API → активны Старт / Пауза / Продолжить / Сброс и поле скорости.

```bash
npm run build       # production-сборка
npm run type-check  # vue-tsc без эмита
```

## Структура

```
src/
├── app/                       — точка входа, стили
├── pages/flight               — страница симулятора
├── widgets/
│   ├── flight-map             — карта OpenLayers, маршрут, маркер самолёта
│   └── flight-controls        — таймер, скорость, кнопки, координаты
├── features/
│   ├── load-route             — useLoadRoute
│   └── flight-control         — useFlightSimulator
└── shared/
    ├── api/route-api          — Api.js + IRouteApi-адаптер
    ├── lib/
    │   ├── flight-simulator   — независимый от фреймворка класс
    │   └── geo                — haversine, bearing, lerp
    └── types                  — GeoPoint, Route
```

Импорты идут только сверху вниз: `app → pages → widgets → features → shared`.

## Что показывает архитектура

- **`FlightSimulator`** не знает о Vue/DOM/OL. UI подписывается через типизированный `mitt`-эмиттер.
- **Расширение событий через дженерик** `<E extends FlightSimulatorEvents>` + `protected`-хуки (`tick`, `computePosition`, `now`) — наследник добавляет события и поведение без правок базового класса.
- **`IRouteApi`** — граница к внешним данным. Для тестов: `useLoadRoute({ getRoute: async () => fixture })`.
- **Composable'ы как мост** между фреймворк-агностичной логикой и Vue. Авто-уборка эмиттера на `onBeforeUnmount`.

## Пример наследника

```ts
interface WindEvents extends FlightSimulatorEvents {
  weather: { wind: number };
}

class WindSimulator extends FlightSimulator<WindEvents> {
  protected override tick() {
    super.tick();
    this.emit('weather', { wind: 5 });
  }
}

// В компоненте:
const sim = new WindSimulator({ speedKmh: 300 });
const { status, position } = useFlightSimulator(sim);
sim.on('weather', ({ wind }) => console.log(wind));
```

## Стек

- `vue`, `ol` (рендер по умолчанию — Canvas).
- `mitt` — типизированный event emitter.
- `vite`, `typescript`, `vue-tsc`.

Гео-математика реализована вручную в `shared/lib/geo` — компактно и без зависимостей. При желании заменяется на `turf.js`.
