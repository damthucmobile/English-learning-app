## Multiple Language Configuration

Muc tieu:

- Cau hinh da ngon ngu cho app React Native.
- Hien tai ho tro 2 ngon ngu: `vi` va `en`.
- Ngon ngu mac dinh la `vi`.
- Nguoi dung co the chuyen ngon ngu trong app va gia tri nay duoc luu de dung lai sau khi mo app.

Rang buoc implementation:

- Khong hardcode user-facing text truc tiep trong screen/component neu text can hien thi cho nguoi dung.
- Toan bo text moi phai them vao dictionary trong `src/i18n/translations.ts`.
- Su dung hook `useI18n()` de lay:
  - `language`
  - `setLanguage()`
  - `t(key, params)`
  - `locale`
  - `getLanguageLabel()`
  - `getThemeLabel()`
- Trang thai ngon ngu duoc persist bang Zustand store tai `src/zustand/languageStore.ts`.
- Neu can format ngay thang, dung `locale` tu `useI18n()` thay vi hardcode `en-*`.

Quy uoc hien tai:

- Default language: `vi`
- Supported languages: `vi`, `en`
- Man hinh Profile la noi chuyen doi ngon ngu.
- Cac man da duoc noi i18n: Splash, Login, Tab Navigator, Profile, Vocabulary, Loader/App shell.
- Vocabulary preview meanings duoc translate theo ngon ngu hien tai ngay luc tra tu.
- Saved vocabulary meanings trong dashboard phai duoc nap lai theo ngon ngu hien tai khi user chuyen language, khong duoc giu nguyen ban da luu o ngon ngu cu.
- Khi doi language, cac hook tai du lieu hien thi can phu thuoc vao `language` de reload lai data da localize.

Checklist khi mo rong them text moi:

1. Them key moi vao ca 2 dictionary `vi` va `en`.
2. Thay text hardcode bang `t('translation_key')`.
3. Neu co tham so dong, dung placeholder dang `{name}` va truyen qua `t(key, { name })`.
4. Neu co date/time, su dung `toLocaleDateString(locale)` hoac API tuong duong voi `locale` hien tai.
5. Chay `npm run type-check` sau khi sua.

Checklist rieng cho du lieu da luu can hien thi theo ngon ngu:

1. Khong gia dinh du lieu da luu trong SQLite da luon dung voi language hien tai.
2. Neu mot field nhu `meanings` can doi theo language, xu ly localize lai trong repository/service layer khi build data cho UI.
3. Su dung cache hop ly de tranh goi translate/dictionary lap lai khong can thiet khi nguoi dung qua lai giua man hinh.
4. Neu localize that bai, fallback an toan ve du lieu da luu truoc do thay vi lam hong dashboard.

Vi du:

```tsx
import { useI18n } from '@src/i18n';

const Example = () => {
  const { t, language, setLanguage, locale } = useI18n();

  return (
    <>
      <Text>{t('login_signIn')}</Text>
      <Text>{new Date().toLocaleDateString(locale)}</Text>
      <Button
        onPress={() => setLanguage(language === 'vi' ? 'en' : 'vi')}
        title={t('profile_language')}
      />
    </>
  );
};
```

Neu sau nay them ngon ngu moi:

1. Mo rong type `AppLanguage`.
2. Them label va locale mapping.
3. Them day du dictionary cho ngon ngu moi.
4. Kiem tra lai tat ca cho co fallback phu hop.
