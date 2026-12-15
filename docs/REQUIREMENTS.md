# Requirements

This document describes **what** Keepsake must do. It is grouped by feature
area, and every requirement has an ID (e.g. `ALB-3`) so the
[roadmap](ROADMAP.md), commits, and future GitHub issues can refer to it.

**When** each requirement gets built is decided in the [roadmap](ROADMAP.md).

- Sections 1–7 are the **MVP**: the first version worth putting online.
- The [Backlog](#backlog-after-mvp) lists features agreed for **later**.

Status legend: ⬜ not started · 🟨 in progress · ✅ done

---

## Glossary

| Term             | Meaning                                                                                              |
| ---------------- | ---------------------------------------------------------------------------------------------------- |
| **User**         | A person with an account.                                                                            |
| **Admin**        | A user with extra rights: creates invites and moderates all content.                                 |
| **Guest**        | Someone using the site who is not logged in.                                                         |
| **Invite link**  | A one-time link, created by an admin, that allows one person to register.                            |
| **Email**        | The user's email address. Used to **log in**; **private**, never shown to other users.               |
| **Username**     | The user's unique account name, e.g. `anna_k`. **Public**; identifies the user unambiguously.         |
| **Display name** | An optional friendly name, e.g. "Anna". **Public**; not unique. If not set, the username is shown instead. |
| **Album**        | A named collection of media, owned by exactly one user. Works like a folder.                         |
| **Cover**        | The image shown for an album on the main page.                                                       |
| **Media**        | One uploaded photo or video. Always belongs to exactly one album.                                    |
| **Owner**        | The user who created an album (and therefore owns its media).                                        |
| **Public / private** | An album's visibility. **Public** = visible to all logged-in users. **Private** = only its owner can see it. |
| **Hidden**       | An album an admin has taken down for moderation. Only its owner and admins can see it.               |

---

## 1. Accounts: registration, login & email (`AUTH`)

| ID      | Requirement                                                                                                         | Status |
| ------- | ------------------------------------------------------------------------------------------------------------------- | ------ |
| AUTH-1  | A guest with a **valid invite link** can register with: **email** (required), **username** (required), **display name** (optional), **password** (required). Without an invite, registration is not possible. | ✅     |
| AUTH-2  | Emails are unique, and usernames are unique. Both are compared case-insensitively (`Anna` = `anna`).               | ✅      |
| AUTH-3  | A registered user logs in with **email + password**, and can log out.                                               | ✅     |
| AUTH-4  | A user stays logged in across page reloads (session), until they log out or the session expires.                    | ✅     |
| AUTH-5  | A failed login shows a generic "invalid email or password" message that doesn't reveal which of the two was wrong.  | ✅     |
| AUTH-6  | **All content requires login.** Guests can only see the login, registration, email-verification and password-reset pages; everything else answers "not logged in" (401), media files included. | ✅     |
| AUTH-7  | Input rules: username 3–32 characters (letters, digits, `.`, `_`, `-`); display name 1–32 characters; password at least 8 characters; email must be a valid email address. | ✅     |
| AUTH-8  | **Email verification:** after registering, the user gets an email with a verification link and **can't log in until they click it**. The link expires after **8 hours**; the user can request a new one. | ⬜ |
| AUTH-9  | **Password reset:** on "Forgot password", the user enters their email and receives a reset link (single-use, expires after **30 minutes**). The page shows the same message whether or not the email exists, so it can't be used to find out who has an account. | ⬜ |
| AUTH-10 | After a password reset, all the user's existing sessions are logged out.                                            | ⬜     |

## 2. Invites (`INV`)

| ID    | Requirement                                                                                                    | Status |
| ----- | -------------------------------------------------------------------------------------------------------------- | ------ |
| INV-1 | An admin can create an **invite link** from the admin page and copy it to send to someone. Links are **not tied to an email address**: whoever has the link can register. | ✅     |
| INV-2 | Each invite link works for **one registration** only and **expires after 24 hours**. It counts as used once an account has been created with it. | ✅ |
| INV-3 | An admin sees a list of invites (created, expires, used by whom) and can **revoke** unused ones.                | ✅     |
| INV-4 | Opening an invalid, expired, used or revoked invite link shows a clear "this invite is no longer valid" page.  | ✅     |
| INV-5 | Opening a valid invite link takes the person straight to the registration form (AUTH-1), where they complete the registration steps. | ✅     |

## 3. User settings & account (`USR`)

| ID    | Requirement                                                                                                     | Status |
| ----- | --------------------------------------------------------------------------------------------------------------- | ------ |
| USR-1 | A logged-in user has a settings page.                                                                           | ⬜     |
| USR-2 | A user can set, change or clear their **display name**. A cleared display name falls back to the username.     | ⬜     |
| USR-3 | The **email** is never visible to other users. No page or API response exposes it to anyone but its owner (and admins). | ⬜ |
| USR-4 | Wherever a user is shown to others, their **display name** is shown (or their username if no display name is set). | ✅     |
| USR-5 | A user can **delete their account** after confirming with their password. This permanently deletes all their albums, media files and sessions. | ⬜ |

## 4. Albums (`ALB`)

| ID    | Requirement                                                                                                          | Status |
| ----- | -------------------------------------------------------------------------------------------------------------------- | ------ |
| ALB-1 | The **main page** lists albums. Each entry shows: **cover**, **album name**, **owner's display name**, **number of media files** (photos + videos together). Empty albums are listed too, with a count of 0. | 🟨 |
| ALB-2 | Albums on the main page are sorted by **creation date, newest first**.                                               | ✅     |
| ALB-3 | A logged-in user can create an album (with a name).                                                                  | ✅     |
| ALB-4 | An owner can rename and delete their album. Deleting an album deletes all its media (files included).                 | 🟨     |
| ALB-5 | Opening an album shows its photos and videos.                                                                        | 🟨     |
| ALB-6 | Only the owner can modify an album: rename, delete, change visibility, set the cover, add or remove media. (Admins: see ADM.) | ⬜ |
| ALB-7 | **Default cover:** the album's oldest photo (videos are skipped, see FUT-5). An **empty album** shows a placeholder saying **"NO MEDIA"**. An album with videos but no photos shows a **video icon** placeholder (until FUT-5). | ⬜ |
| ALB-8 | **Choosing a cover:** when the owner opens a photo in their album, its "⋯" menu has **"Set as cover"**.              | ⬜     |
| ALB-9 | If the chosen cover photo is deleted, the album goes back to the default cover (ALB-7).                              | ⬜     |

## 5. Media (`MED`)

| ID    | Requirement                                                                                            | Status |
| ----- | ------------------------------------------------------------------------------------------------------ | ------ |
| MED-1 | An owner can upload photos and videos **into one of their albums**. Uploading without an album is not possible. | 🟨 |
| MED-2 | An owner can delete media from their album.                                                            | 🟨     |
| MED-3 | Only allowed file types are accepted (JPEG, PNG, GIF, WebP, AVIF, MP4, WebM, MOV), up to a size limit. | ✅     |
| MED-4 | Users who can see an album can view its photos and play its videos (including seeking).                | 🟨     |

> 🟨 items work and albums have owners (Stage 4), but anyone logged in can still change
> any album: "only the owner may modify" (ALB-6) comes in Stage 6. ALB-1 still lacks covers.

## 6. Visibility (`VIS`)

| ID    | Requirement                                                                                                     | Status |
| ----- | --------------------------------------------------------------------------------------------------------------- | ------ |
| VIS-1 | Every album is either **public** or **private**; the owner can switch it at any time.                           | ⬜     |
| VIS-2 | New albums are **private** by default (so an owner can finish uploading before anyone sees it).                  | ⬜     |
| VIS-3 | Public albums are visible to **all logged-in users**. (Guests see nothing; see AUTH-6.)                          | ⬜     |
| VIS-4 | Private albums are visible only to their owner (and admins). On the main page the owner sees them marked as "private". | ⬜ |
| VIS-5 | Privacy applies to the **files too**: a private album's photo/video URLs must not work for anyone else.          | ⬜     |
| VIS-6 | To anyone who isn't allowed to see it, a private or hidden album behaves as if it doesn't exist (404, not 403, so its existence isn't revealed). | ⬜ |

## 7. Admin & moderation (`ADM`)

| ID    | Requirement                                                                                                     | Status |
| ----- | --------------------------------------------------------------------------------------------------------------- | ------ |
| ADM-1 | Users have a **role**: `user` or `admin`. The first admin is created with a **command-line script** on the server (`npm run create-admin`); there is no way to become admin through the website. The script asks for the password at a hidden prompt (never as a command argument, so it doesn't end up in shell history), marks the account as email-verified, and refuses to overwrite an existing account. | ✅ |
| ADM-2 | An admin has an admin page with invites (INV) and moderation tools.                                             | 🟨     |
| ADM-3 | An admin can see **all** albums and media, including private ones, so that any content can be moderated.       | ⬜     |
| ADM-4 | An admin can **hide** any album: it disappears for everyone except its owner and admins, and the owner can't make it visible again until an admin un-hides it. The owner sees it marked as "hidden by admin". | ⬜ |
| ADM-5 | An admin can **delete** any album or media file.                                                               | ⬜     |
| ADM-6 | An admin can **disable** a user account (they can't log in; their albums are hidden from others) and re-enable it, or **delete** it completely (as in USR-5). | ⬜ |
| ADM-7 | The last remaining admin can't delete or disable their own account, so the site always has an admin.             | ⬜     |

---

## Non-functional requirements (`NFR`)

| ID    | Requirement                                                                                                  | Status |
| ----- | ------------------------------------------------------------------------------------------------------------ | ------ |
| NFR-1 | Passwords are stored only as slow, salted hashes (scrypt, argon2 or bcrypt), never in plain text.            | ✅     |
| NFR-2 | Every permission check happens **on the server**. Hiding a button in the UI is a convenience, not security.   | ⬜     |
| NFR-3 | Login, registration, password reset and "resend verification" are rate-limited to slow down abuse.           | 🟨     |
| NFR-4 | Runs locally with `npm run dev`. The only local dependency besides Node.js is Docker, which runs the database automatically; no external (online) services. Must later be deployable publicly. | ✅ |
| NFR-5 | **Emails in development** are not really sent: they are printed to the server console (or caught by a local mail viewer), so NFR-4 still holds. In production they go through an email provider (SMTP). | ⬜ |
| NFR-6 | Invite, verification and reset links contain long random tokens. The database stores only a **hash** of each token, so a leaked database can't be used to register, verify or reset passwords. | 🟨     |

---

## Backlog (after MVP)

Agreed features that are **not** part of the MVP. When one gets scheduled, move it into the sections above with a proper ID.

| ID    | Feature                                                                                           |
| ----- | ------------------------------------------------------------------------------------------------- |
| FUT-1 | Change username (from the settings page).                                                         |
| FUT-2 | Change email (from the settings page), with verification of the new address.                     |
| FUT-3 | **Roles:** the admin can give other users a **moderator** role with some or all of the moderation rights. |
| FUT-4 | **Sharing private albums** with specific users or through a secret link.                          |
| FUT-5 | Use a **video** as an album cover (needs video poster frames, see the roadmap's thumbnails stage). Replaces the video icon placeholder from ALB-7. |
| FUT-6 | Moderation **audit log**: who hid, deleted or disabled what, and when.                            |

---

## Decisions

Answers to earlier questions, kept so we remember *why* things are the way they are.

| Date       | Decision                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------- |
| 2026-12-09 | Log in with **email** (private). **Username** is public, required and unique; **display name** is optional and falls back to the username (like Discord). Display names don't need to be unique. |
| 2026-12-09 | New albums are **private** by default.                                                                         |
| 2026-12-09 | **Everything requires login** for now. "Public" means visible to all registered users, not to guests.          |
| 2026-12-09 | Albums work like folders: every media file belongs to exactly one album.                                       |
| 2026-12-09 | Main page shows the **total** media count (photos + videos) per album.                                          |
| 2026-12-09 | Main page is sorted by album **creation date, newest first**.                                                  |
| 2026-12-09 | Input rules as in AUTH-7.                                                                                      |
| 2026-12-09 | Registration is **invite-only**; admins create invite links.                                                   |
| 2026-12-09 | Changing username/email is **post-MVP** (FUT-1, FUT-2).                                                        |
| 2026-12-09 | Empty albums are shown on the main page with a count of 0 and a "NO MEDIA" placeholder cover.                  |
| 2026-12-09 | Albums have a **cover**: the first photo by default; the owner can pick another with "Set as cover".            |
| 2026-12-09 | **Password reset** and **email verification** are part of the MVP.                                            |
| 2026-12-09 | Users can **delete their account** (MVP).                                                                       |
| 2026-12-09 | The **admin does all moderation** for now; moderator roles are post-MVP (FUT-3).                                |
| 2026-12-09 | Sharing private albums is **post-MVP** (FUT-4).                                                                |
| 2026-12-09 | Invite links: **single-use**, expire after **24 hours**, not tied to an email address (INV-1, INV-2).           |
| 2026-12-09 | First admin is created with a **command-line script** on the server (ADM-1). This is the standard approach: only someone who already controls the server can run it, unlike "first registered user becomes admin" or a default password. |
| 2026-12-09 | **Admins can see private albums** (ADM-3). "Private" means private from other users, not from the admin.        |
| 2026-12-09 | **Hide** is reversible and keeps the files; **delete** is permanent (ADM-4, ADM-5).                             |
| 2026-12-09 | A **disabled** user's public albums are hidden from others while the account is disabled (ADM-6).               |
| 2026-12-09 | Default cover is the **oldest photo**; videos are skipped until FUT-5. Empty albums show a **"NO MEDIA"** placeholder (ALB-7). |
| 2026-12-09 | Link lifetimes: email verification **8 hours**, password reset **30 minutes** (AUTH-8, AUTH-9).                 |
| 2026-12-09 | Albums with **only videos** show a **video icon** placeholder until video covers are implemented (ALB-7, FUT-5). |
| 2026-12-11 | Database: **PostgreSQL** instead of SQLite. SQLite would handle the load, but PostgreSQL is easier to host (managed databases with backups), handles case-insensitive uniqueness properly (AUTH-2), and is the industry standard. Runs locally in **Docker** (NFR-4 updated). |
| 2026-12-15 | Password hashing with Node's built-in **scrypt** (OWASP-recommended settings) instead of argon2: argon2 needs a native C++ build, which failed on Windows without Visual Studio Build Tools. scrypt meets NFR-1 with no extra dependency. |
