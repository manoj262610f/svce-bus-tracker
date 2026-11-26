# Stage 1 Setup & Testing Guide — SVCE Bus Tracker

## 1. Firebase Console Configuration

Firebase project **`hypnic-factor-nlcf1`** (database ID: `ai-studio-abfd3982-e630-4622-9e79-6d7c0d3bd083`) is provisioned and `firestore.rules` has been deployed.

### Required Manual Step for Email/Password Login & Registration
Google Sign-In is enabled automatically by provisioning. Because Stage 1 also includes Email/Password registration, login, and password reset:
1. Open the [Firebase Console](https://console.firebase.google.com/project/hypnic-factor-nlcf1/authentication/providers).
2. Go to **Authentication -> Sign-in method**.
3. Click **Add new provider** -> **Email/Password** -> toggle **Enable** -> **Save**.
4. Verify your preview/app domain is listed under **Authentication -> Settings -> Authorized domains**.

## 2. Bootstrapping the First College (SVCE) & Roles

1. Sign in as the bootstrapped Super-Admin (`manojreddy8022@gmail.com`) via **Continue with Google**.
2. On the **Platform Super-Admin Console** (`/super-admin`), click **Initialize SVCE Tenant** to create `/colleges/svce` in Firestore.
3. Public sign-ups always start with the `student` role enforced by Firestore Security Rules.
4. Users requesting `driver` or `college_admin` submit a verification request with their Employee/License ID; **College Admins** approve `driver` requests for their own college, and **Super-Admins** approve `college_admin` or `driver` requests platform-wide.

## 3. Stage 1 Verification Checklist

1. **Student Registration**: Register via `/register` with SVCE selected; verify email verification gate blocks database access until verified.
2. **Student Login & Redirect**: Log in via Email/Password or Google; confirm redirect to `/student`.
3. **Role-Based Route Protection**: While logged in as a Student, navigate directly to `/admin`, `/driver`, or `/super-admin`; confirm immediate redirect back to `/student`.
4. **Password Reset**: Test `/forgot-password` and confirm Firebase sends a reset email.
5. **Driver Promotion Flow**: Submit a Driver verification request from `/register` or `/student/profile`; approve it from `/admin` or `/super-admin`; verify live transition to `/driver`.
6. **Multi-College Isolation**: Register a second college in `/super-admin` and confirm users/announcements from one `collegeId` never appear in another `collegeId`.
7. **Security Rules Lint**: Run `npx eslint firestore.rules` and confirm 0 errors.
