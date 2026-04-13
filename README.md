# Voice repeater (Expo)

Застосунок записує мову з мікрофона після перевищення порогу гучності, зупиняє запис після тиші, відтворює фрагмент з підвищеним pitch (`expo-av`). Персонаж відображається через `rive-react-native`. Зовнішні сервіси не використовуються.

## Структура проєкту та відповідальність

### Екран і маршрутизація

| Шлях | Призначення |
|------|-------------|
| `app/_layout.tsx` | Кореневий layout додатку (Expo Router). |
| `app/(tabs)/_layout.tsx` | Конфігурація вкладок нижньої панелі. |
| `app/(tabs)/index.tsx` | Головний екран repeater: підключення хука аудіо, Rive, текст стану, помилки. |
| `app/modal.tsx` | Маршрут модального вікна (шаблон Expo Router). |

### Логіка repeater

| Шлях | Призначення |
|------|-------------|
| `hooks/use-repeater-audio.ts` | Цикл роботи: дозвіл на мікрофон, моніторинг metering, перехід monitoring → voice recording, зупинка по тиші, відтворення, повторний запуск моніторингу; cleanup у `useEffect`. |
| `lib/repeater/constants.ts` | Числові налаштування: поріг dB, тривалість тиші, інтервал опитування, швидкість відтворення (pitch), обрізка пре/пост тиші. |
| `lib/repeater/audio.ts` | Створення запису з metering, режими `Audio.setAudioModeAsync` для запису/відтворення, читання metering, зупинка запису. |
| `lib/repeater/clip.ts` | Розрахунок кінцевої позиції відтворення для обрізки тиші в кінці кліпу. |
| `lib/repeater/rive.ts` | Оновлення входів state machine Rive (`idle` / `listening` / `playing`) за іменами з конкретного `.riv`. |

### UI repeater

| Шлях | Призначення |
|------|-------------|
| `components/repeater/mic-level-badge.tsx` | Індикатор увімкненого мікрофона, поточне значення metering і поріг у dB, смуга рівня. |

### Ресурси

| Шлях | Призначення |
|------|-------------|
| `assets/rive/wave-hear-and-talk.riv` | Файл анімації Rive для персонажа. |


## Запуск

```bash
npm install
npx expo start
```

Для нативних можливостей (Rive, стабільний доступ до мікрофона) потрібен development build: `npx expo run:ios` або `npx expo run:android`.
