## Profile Screen Prompt

Muc tieu:

- Code lai giao dien man Profile theo huong hien dai, sach, co diem nhan thi giac va de thao tac.
- Van giu lai logic hien co: hien thong tin user, doi theme, doi ngon ngu, dang xuat.
- UI phai hop voi he thong theme sang/toi va text phai di qua i18n.

Yeu cau giao dien:

- Tao mot hero card o dau man hinh de nhan manh danh tinh nguoi dung.
- Hien avatar dang initials, ten, email va mot mo ta ngan cho khu vuc profile.
- Co khu vuc tom tat nhanh cho cac trang thai quan trong nhu ngon ngu, theme, trang thai hien tai.
- Co khu vuc preference de thao tac nhanh voi theme va language, uu tien dang row/card thay vi chi la nut phang.
- Co khu vuc account rieng cho hanh dong dang xuat.

Yeu cau ky thuat:

- File chinh: `src/features/profile/screens/ProfileScreen.tsx`.
- Khong hardcode text hien thi; them key vao `src/i18n/translations.ts` va dung `useI18n()`.
- Tan dung theme tokens san co tu `useTheme()`.
- Khong them thu vien UI moi neu khong can thiet.
- Giu thay doi gon va phu hop voi style codebase hien tai.

Checklist khi sua tiep:

1. Kiem tra ca light mode va dark mode.
2. Dam bao text khong bi tran tren man hinh nho.
3. Sau khi sua chay `npm run type-check`.
4. Neu them text moi, cap nhat day du cho `vi` va `en`.
