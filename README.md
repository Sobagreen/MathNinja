# Math Ninja

Игра на устный счёт с клинком и сюрикенами. Чистый HTML/CSS/JS без сборщиков: открывается прямо в браузере.

- Режимы: **Путь клинка**, **Ночной дозор**, **Дзэн**
- Сложность: Ученик / Самурай / Мастер
- Управление: мышь или тач, клавиши 1–8, Q/W/E + A/S в кузнице, Shift — фокус, P/Esc — пауза

## Запуск в браузере

Файлы `index.html`, `styles.css` и папка `src/` — это вся игра. Откройте `index.html` через любой статический сервер, например:

```bash
python3 -m http.server 8000
# затем откройте http://localhost:8000
```

## Сборка Android APK

Android-обёртка сделана на [Capacitor](https://capacitorjs.com). Веб-часть копируется в `www/`, а папка `android/` — готовый Gradle-проект.

### Что нужно на машине

| Инструмент | Версия |
| --- | --- |
| Node.js | 22 или новее |
| JDK | 21 (17+ тоже работает) |
| Android SDK | платформа **Android 16 (API 36)** и build-tools; проще всего через Android Studio |

### Шаги

```bash
git clone https://github.com/Sobagreen/MathNinja.git
cd MathNinja
npm ci                  # зависимости Capacitor
npm run android:sync    # собрать www/ и скопировать его в android/
cd android
./gradlew assembleDebug # отладочный APK
```

Готовый файл: `android/app/build/outputs/apk/debug/app-debug.apk`. Его можно установить на телефон, разрешив установку из неизвестных источников.

Тот же проект можно открыть в Android Studio: `npm run android:open`, затем **Build → Build APK(s)**.

### Сборка релиза (подписанный APK)

1. Создайте ключ один раз (сохраните файл и пароли, без них обновления приложения не выйдут):

   ```bash
   keytool -genkeypair -v -keystore mathninja-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias mathninja
   ```

2. Переместите `mathninja-release.jks` в `android/` и создайте `android/keystore.properties`:

   ```properties
   storeFile=mathninja-release.jks
   storePassword=ваш_пароль
   keyAlias=mathninja
   keyPassword=ваш_пароль
   ```

3. Соберите релиз:

   ```bash
   cd android
   ./gradlew assembleRelease
   ```

   Файл: `android/app/build/outputs/apk/release/app-release.apk`.

Ключ и `keystore.properties` добавлены в `.gitignore`. Не коммитьте их в репозиторий.

### Сборка в GitHub Actions

В репозитории есть workflow `.github/workflows/android-apk.yml`. Он собирает отладочный APK на серверах GitHub и выкладывает его как артефакт. Запустите его вручную: вкладка **Actions → Android APK → Run workflow**. Артефакт `mathninja-debug-apk` появится в результатах запуска.

## Что важно знать

- **Идентификатор приложения**: `ru.mathninja.game` (задан в `capacitor.config.json` и `android/app/build.gradle`). Меняйте его до первой публикации, потом это сделать нельзя.
- **Версия**: `versionCode` и `versionName` в `android/app/build.gradle`. Для каждого нового APK увеличивайте `versionCode`.
- **Иконка**: генерируется скриптом `python3 scripts/make-icons.py` (без внешних библиотек). Перегенерируйте после изменения дизайна.
- **Кнопка «Назад»** на Android: в игре ставит паузу, на паузе продолжает, в итогах возвращает в меню, в меню закрывает приложение.
- **Обновление веб-кода**: после любых изменений в `index.html`, `styles.css` или `src/` выполните `npm run android:sync`, иначе APK будет содержать старую версию.
