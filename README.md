# **gift-app** 

**🌐 Live at: [gift-app-project.netlify.app](https://gift-app-project.netlify.app/)**

**Gift App** is a web-based gift-giving and tracking tool built for the **Software Design course (CSC480 / HCI 521\)** at the **State University of New York (SUNY) at Oswego**, Fall 2026\. It replaces the scattered mix of phone notes, browser bookmarks, and email receipts people use to remember gift ideas, sizes, preferences, and what has already been given.

## **Table of Contents**

* [gift-app](#gift-app)   
  * [Table of Contents](#table-of-contents)   
  * [What is Gift App?](#what-is-gift-app)   
  * [Who is it for?](#who-is-it-for)   
  * [How to Access?](#how-to-access)   
  * [Getting Started](#getting-started)   
    * [Step 1 — Create an Account](#step-1--create-an-account)   
    * [Step 2 — Log In](#step-2--log-in)   
    * [Light and Dark Mode](#light-and-dark-mode)   
  * [For Gift Givers](#for-gift-givers)   
    * [Your Dashboard](#your-dashboard)   
    * [Managing People](#managing-people)   
    * [Viewing a Person's Profile](#viewing-a-persons-profile)   
    * [Adding a Gift](#adding-a-gift)   
    * [All Gifts](#all-gifts)   
  * [For Gift Receivers](#for-gift-receivers)   
    * [My Wish List](#my-wish-list)   
    * [Your Gift Preferences](#your-gift-preferences)   
  * [Data & Privacy](#data--privacy)   
  * [Supported Browsers](#supported-browsers)   
  * [Known Limitations](#known-limitations)   
  * [Future Developments](#future-developments)   
    * [Notifications & Reminders](#notifications--reminders)   
  * [Glossary](#glossary)   
  * [Architecture](#architecture)   
    * [System Overview](#system-overview)   
    * [Tech Stack](#tech-stack)   
    * [Deployment](#deployment)   
  * [Contributing](#contributing)   
  * [License](#license) 

## **What is Gift App?**

People who give gifts regularly lose track of things. Ideas seen in a store or on social media are forgotten, nobody remembers who has already been bought for, and receipts needed for returns disappear.

**Gift App fixes that.** It gives gift givers one place to:

* Keep a list of the **people** they buy gifts for.  
* Record each person's **preferences and sizes** (interests, dislikes, favorite colors, sizes).  
* Track **gifts** by person and occasion, including whether a gift still needs to be bought or has been purchased.  
* See **upcoming dates** so gift planning starts early.

It also helps gift receivers: you can keep a **wish list** and a set of **personal gift preferences** to share with the people who buy for you.

## **Who is it for?**

| User Type | What they do |
| :---- | :---- |
| **Gift Giver** | Tracks people, preferences, gift ideas, purchases, and upcoming occasions |
| **Gift Receiver** | Maintains a wish list and personal preferences (likes, dislikes, interests, sizes) |

Every account can do both. Everyone can give and receive gifts.

## **How to Access?**

Gift App is a **web application**, so there is nothing to install. Open it in your browser on a desktop or laptop computer:

[**https\://gift-app-project.netlify.app/**](https://gift-app-project.netlify.app/)

Gift App is designed for desktop and laptop screens. A mobile app is out of scope for this project.

**First load may be slow.** The backend runs on a free hosting tier and goes to sleep when idle. The first sign-in after a quiet period can take about a minute.

## **Getting Started**

### **Step 1 — Create an Account**

1. Open Gift App and click **Create Account** on the login page.  
2. Enter your **First Name**, **Last Name**, **Email**, **Password** and **Confirm Password**. The eye icon shows or hides a password.  
3. Click **Create Account**.  
4. You are returned to the login page. If the email is already in use, you will see "An account with those details already exists."

Already registered? Click **Log In** at the bottom of the form.

### **Step 2 — Log In**

1. Open Gift App.  
2. Enter your **Email** and **Password**.  
3. Click **Log In**.  
4. You land on your **Dashboard**.

If login fails you will see an "Unable to log in" message. Check your email and password and try again.

Your session is kept for the current browser tab. Closing the tab signs you out.

### **Light and Dark Mode**

Choose how Gift App looks with the three icon buttons at the bottom of the side menu:

| Option | What it does |
| :---- | :---- |
| **Light** (sun icon) | Always uses the light theme (default) |
| **Dark** (moon icon) | Always uses the dark theme |
| **Auto** (circular arrows icon) | Follows your computer's light or dark setting |

Your choice applies to every page and is remembered in the same browser.

## **For Gift Givers**

After you log in, the side menu takes you between **Dashboard**, **My Wish List**, **People** and **All Gifts**. Use **Log out** (top right) when you are done.

### **Your Dashboard**

The Dashboard opens with a **Welcome\!** message and three summaries:

- **People** — the people you are tracking  
- **Gifts to Buy** — gifts you still need to purchase, with their dates  
- **My Wishlist** — things you would like to receive

Quick actions on the Dashboard: **Add Person**, **Add Gift** and **Add Item** each open a window right there. Each summary also has a **View all** link. The arrow beside a person opens their profile, and the arrow beside a wishlist item opens My Wish List.

**Add Item** adds to your own wish list: enter the item and its price, choose a **Priority** and **Status**, then click **Save item** (or **Cancel**). The window closes and the **My Wishlist** summary updates. If saving fails, the window stays open so you can try again.

If you have not added anyone yet, the People area shows "Add a person to start tracking gifts."

### **Managing People**

The **People** page lists everyone you give gifts to.

1. Click **Add Person** on the People page or the Dashboard. A window opens.  
2. Enter a **First Name** and **Last Name** (both are required). **Email** is optional.  
3. Click **Save Person** (or **Cancel**, the **X** or the **Esc** key to close without saving).

Pressing **Enter** in a field also saves. The button shows **Saving…** while the request is sent, so extra clicks do not add the person again. When it is done, the window closes and a message confirms who was added; you do not need to refresh the page.

If something goes wrong, a message in the window explains it. The window stays open with what you typed so you can try again. Retrying the same details shortly afterwards will not add the person twice, even if the first attempt did reach the server. If the list itself could not be loaded, click **Retry loading people**.

Use the **Search for people** box to filter the list. Click a person's card to open their profile.

### **Viewing a Person's Profile**

A person's profile shows what you know about them and the gifts you have tracked for them:

| Section | What it holds |
| :---- | :---- |
| **Relationship** | How you know them, for example, friend |
| **Favorite Colors** | Colors they like |
| **Sizes** | Clothing and other sizes |
| **Interests** | Things they enjoy |
| **Dislikes** | Things to avoid |
| **Gift list** | Gifts tracked for this person (**Item**, **Priority**, **Status**, **Added**) |

Fields with no information show **Not provided**. Use **People** in the breadcrumb to return to the list.

- Click **Add Gift** to add an item to their list. In the window that opens, enter the item, then click **Save item** (or **Cancel**).
- Enter a price and choose a **Status**. Both are saved, and a message confirms the gift was added. **Priority** and the **Added** date are not saved yet for other people's gifts.
- To remove a person, click **Delete person** at the bottom of their profile, then **Delete person** again in the window that opens (or **Cancel** to keep them). This also deletes every gift on their list and cannot be undone.

### **Adding a Gift**

Click **Add Gift** on the Dashboard. In the **Add Gift** window:

| Field | What to enter |
| :---- | :---- |
| **Gift Name** | What the gift is (required) |
| **Gift Link** | A link to the item |
| **Quantity** | How many (1 if left blank) |
| **Occasion** | For example, Birthday, Anniversary or Holiday |
| **Who is this gift for?** | Choose a person (required) |
| **Set Status** | *Need to buy* or *Purchased* |

Click **Add Gift** to save, or the **X** or the **Esc** key to close without saving. If the save fails, the window stays open with a message so you can try again. Gifts marked *Need to buy* show under **Gifts to Buy** on your Dashboard.

### **All Gifts**

**All Gifts** lists every gift you are tracking, whatever its date. Three summary tiles sit at the top:

| Summary tile | What it tells you |
| :---- | :---- |
| **Gifts in next 30 days** | Gifts for occasions coming up soon |
| **Gifts still to buy** | How many gifts are not yet purchased |
| **Gifts with no date** | Gifts without an occasion date |

Below the tiles, each gift shows the days until its occasion (negative once it has passed, a dash with no date), the person, the gift, the occasion and a status such as **Not purchased**. Use **Search gifts, dates or people** to narrow the list, or the filter button to show **All gifts**, **Purchased** or **Not purchased**.

## **For Gift Receivers**

### **My Wish List**

**My Wish List** is your own list of things you would like to receive.

- Each item has a **Priority** and **Status** (for example *Medium* and *Wanted*).  
- Click **Add to My Wish List** to add an item.  
- Click **Save item** once. The window closes and a message confirms the item was saved with its priority and status. The **Added** date is not saved yet. If saving fails, the window stays open so you can try again; retrying the same new item shortly afterwards will not add it twice.  
- Use **Search** to find items, or open the **filter** and click **Apply** (or **Reset** to clear filters).

### **Your Gift Preferences**

Your Gift Preferences is where you describe yourself so others can buy for you well. **My Wish List** shows your saved colors, sizes, interests and dislikes. Open a preference tile to reach the full page, fill in what applies, then click **Save Preferences**:

- **Favorite Colors**  
- **Clothing Size** (shirt, pant, shoe, jacket, dress)  
- **Style Preferences** and **Favorite Brands**  
- **Favorite Food & Drink**  
- **Jewelry Preferences** (ring size, metal)  
- **Likes**, **Dislikes** (things you would prefer not to receive) and **Interests**

If preferences cannot be saved or loaded, click **Retry loading**.

## **Data & Privacy**

Gift App stores the people, gifts and preferences you enter so you can see them again when you log in. Only you can see your own account's information.

## **Supported Browsers**

| Browser | Supported |
| :---- | :---- |
| Google Chrome | Yes |
| Mozilla Firefox | Yes |
| Apple Safari | Yes |

## **Known Limitations**

- **Web only.** There is no mobile app, and phones and tablets are not optimized.  
- **Single account per person.** Accounts are not shared, so there is no real-time collaboration on lists.  
- **Slow first request.** The backend sleeps when idle (see [How to Access](#how-to-access)).  
- **Backend restarts sign you out.** Login tokens are invalidated on redeploy, so you will need to log in again.  
- **Pull request previews cannot log in** or call the API.

## **Future Developments**

This feature is not part of Gift App today.

### **Notifications & Reminders**

Gift App does not send notifications or reminders yet. Upcoming dates and gifts still to buy are shown on your **Dashboard** and **All Gifts** page.

## **Glossary**

| Term | Definition |
| :---- | :---- |
| **Person** | Someone you track gifts and preferences for |
| **Gift** | An item you plan to give, or have given, to a person |
| **Occasion** | The event a gift is for, such as a birthday or holiday |
| **Gift Status** | Whether a gift is *Need to buy* or *Purchased* |
| **Wish List** | Items you would like to receive |
| **Preferences** | Likes, dislikes, interests, and sizes used to choose gifts |
| **Dashboard** | Your home page summary of people, gifts to buy, and upcoming dates |
| **JWT** | JSON Web Token — the signed token the app uses to keep you logged in |
| **WCAG** | Web Content Accessibility Guidelines — the accessibility standard the project follows |
| **ADR** | Architecture Decision Record — a short wiki page recording a design decision |

## **Architecture**

Gift App is a decoupled web application: a Carbon Design System frontend talks to an Open Liberty (MicroProfile) backend over REST, backed by PostgreSQL.

### **System Overview**

```
Browser
  │
  ▼
Frontend (Vite + Carbon Web Components) ── Netlify
  │   REST + JWT (Authorization: Bearer ...)
  ▼
Backend (Open Liberty, JAX-RS) ── Render (Docker)
  │
  ▼
PostgreSQL ── Neon
```

Main API resources: `/auth` (login, signup), `/user`, `/user/{id}/person`, `/user/{id}/gift`, `/user/{id}/preferences` and `/user/{id}/wished_items`. See `frontend/docs/api-expectations.md` for the current contract.

### **Tech Stack**

| Layer | Technology |
| :---- | :---- |
| **Frontend** | Plain JavaScript, Vite, IBM Carbon Design System (Web Components), Storybook |
| **Frontend Testing** | Vitest, Testing Library, Playwright, Happo (visual regression) |
| **Backend** | Java 21, Jakarta EE, Open Liberty, Eclipse MicroProfile, JAX-RS, Maven |
| **Database** | PostgreSQL on Neon |
| **Authentication** | Email and password login, JSON Web Tokens (JWT) |
| **CI/CD** | GitHub Actions, Netlify, Render |
| **Hosting** | Netlify (frontend), Render (backend), GitHub Pages (Storybook) |

Why these choices: see the ADRs on the [wiki](../../wiki).

### **Deployment**

| Piece | Where |
| :---- | :---- |
| **Frontend** | Netlify — [https\://gift-app-project.netlify.app/](https://gift-app-project.netlify.app/). Pull requests get a Deploy Preview. |
| **Backend** | Render — Docker web service built from `Dockerfile.render`. Health check at `/gift-app/api/ping`. |
| **Database** | Neon PostgreSQL. The backend reads the password from `POSTGRES_PASSWORD`. |
| **Storybook** | GitHub Pages, deployed by CI. |

Render setup is in [`docs/render-deployment.md`](http://docs/render-deployment.md). Required variables are `POSTGRES_PASSWORD`, `FRONTEND_ORIGIN`, `KEYSTORE_PASSWORD`, `JWT_ISSUER` and `PORT`. **Never commit secrets.**

Repository layout:

```
.
├── src/                 # Backend (Open Liberty, JAX-RS)
├── pom.xml              # Maven config (backend)
├── Dockerfile           # Local / packaging image
├── Dockerfile.render    # Production image used on Render
├── deploy/render/       # Liberty overrides for Render
├── docs/                # Deployment and QA documentation
├── netlify.toml         # Netlify build settings
├── frontend/            # Vite + Carbon Web Components app
│   ├── pages/           # One HTML file per page
│   ├── src/             # App code, components, API client
│   └── stories/         # Storybook stories
└── .github/             # Workflows, CODEOWNERS, issue and PR templates
```

---

## **Contributing**

`main` and `develop` are protected, so nobody pushes directly to either. Create a feature branch off `develop` (for example `feat/backend-setup`), open a pull request into `develop`, and fill out the [PR template](http://.github/PULL_REQUEST_TEMPLATE.md). Write commits with [Conventional Commits](https://www.conventionalcommits.org/) and review with [Conventional Comments](https://conventionalcomments.org/). At the end of each sprint, `develop` is released to `main` with a merge commit. Full details: [Branching and Pull Requests](../../wiki/Branching-and-Pull-Requests) and [Team Workflow](../../wiki/Team-Workflow).

**Prerequisites** — JDK 21, Node.js 22+ and npm, Git, Maven (or use the included `mvnw` wrapper).

**Quick start:**

```sh
git clone https://github.com/Paul-Austin-Oswego-CSC480-HCI521/gift-app.git
cd gift-app
```

Backend — create `server.env` next to `server.xml` (under `src/main/liberty/config`) with the database password, without quotes:

```
POSTGRES_PASSWORD=your-password-here
```

```sh
mvn liberty:dev   # API at http://localhost:9080/gift-app/api (check GET /gift-app/api/ping)
```

To build the container image instead:

```sh
mvn package
docker build -t gift-app .
docker run -p 9080:9080 -p 9443:9443 gift-app
```

Frontend:

```sh
cd frontend
npm install
cp .env.example .env   # adjust VITE_API_BASE_URL if needed
npm run dev            # http://localhost:5173
npm run storybook      # component explorer at http://localhost:6006
```

**Running tests:**

| What | Command |
| :---- | :---- |
| Backend unit tests | `./mvnw test` |
| Backend integration tests (server not running) | `mvn clean verify` |
| Frontend unit and component tests | `cd frontend && npm test` |
| Accessibility checks on every Storybook story | `cd frontend && npm run test:a11y` |

GitHub Actions runs backend unit tests, frontend lint and unit tests, Happo visual regression and the Storybook deploy. Testing is split by layer ([ADR-006](../../wiki/ADR-Testing-Ownership)): Front End owns visual and component tests, Back End owns API and database tests, and QA owns user workflows, regression, load and system verification with Playwright (see [Playwright for QA](../../wiki/Playwright-for-QA)).

Feel free to open an issue or pull request — PR and issue templates are provided in the repo.

## **License**

Licensed under the **MIT License**. See [LICENSE](http://LICENSE).

Copyright © 2026 CSC480/HCI521 Fall 2026 Team (Oswego).

---

*Gift App was developed as part of the CSC480 / HCI 521 Software Design course at SUNY Oswego, Fall 2026\.*