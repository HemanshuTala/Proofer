# FounderReach — Data Sources

This document describes the data sourcing methodology for the FounderReach startup and founder database.

## Methodology

All startup and founder records were manually researched using publicly available sources. No data was scraped from LinkedIn or other platforms that restrict automated access. No personal data was purchased from third-party data brokers.

**Sources used:**
1. Official company websites (About, Team, Leadership pages)
2. Official press releases and blog announcements
3. Crunchbase public company profiles
4. TechCrunch, Inc42, YourStory, and Economic Times startup coverage
5. GitHub organisation profiles (for technology signal)
6. Conference speaker biographies (public event programmes)
7. Product Hunt launch pages

**What is stored:**
- Startup name, description, industry, headquarters, founding year — from official sources.
- Stage — from Crunchbase or verified press coverage.
- Technology focus — from engineering blogs, job postings, and product documentation.
- Founder name, designation — from official company Team/About pages.
- Founder education, background — from public biographies only.
- Founder LinkedIn URL — public profile URL only, not scraped data.
- Founder email — only if explicitly listed in a public company source (currently 0 in dataset).

**What is not stored:**
- Private funding amounts not publicly disclosed.
- Employee count estimates from non-official sources.
- Founder contact details not publicly published.
- Any data obtained by bypassing access controls or website terms of service.

**Last data review:** December 2026

---

## Per-Startup Source Records

### Razorpay
- Official website: https://razorpay.com/about/
- LinkedIn: https://www.linkedin.com/company/razorpay/
- Careers: https://razorpay.com/jobs/

### Postman
- Official website: https://www.postman.com/company/about-postman/
- Careers: https://www.postman.com/company/careers/

### BrowserStack
- Official website: https://www.browserstack.com/company
- Careers: https://www.browserstack.com/careers

### Freshworks
- Official website: https://www.freshworks.com/company/about/
- LinkedIn: https://www.linkedin.com/company/freshworks-inc/

### Zoho
- Official website: https://www.zoho.com/aboutus.html

### Juspay
- Official website: https://juspay.in/about

### Sarvam AI
- Official website: https://www.sarvam.ai/about

### Meesho
- Official website: https://meesho.io/company
- Crunchbase: https://www.crunchbase.com/organization/meesho

### CRED
- Official website: https://cred.club/about
- Press coverage: https://inc42.com/startups/cred/

### Groww
- Official website: https://groww.in/about
- LinkedIn: https://www.linkedin.com/company/groww/

### Chargebee
- Official website: https://www.chargebee.com/company/about/
- Careers: https://www.chargebee.com/careers/

### Hasura
- Official website: https://hasura.io/about/
- Careers: https://hasura.io/careers/

### Fynd (Shopsense AI)
- Official website: https://www.fynd.com/about

### Krutrim
- Official website: https://olakrutrim.com
- Press coverage: https://techcrunch.com (Krutrim funding announcement)

### Zepto
- Official website: https://www.zeptonow.com/about
- Press: https://inc42.com (Zepto funding coverage)

### Leap Finance
- Official website: https://www.leapfinance.com/about

### Locus
- Official website: https://locus.sh/about/

### Onsurity
- Official website: https://www.onsurity.com/about/

### Khatabook
- Official website: https://khatabook.com/about/

### Smallcase
- Official website: https://www.smallcase.com/about

### Niyo Solutions
- Official website: https://www.goniyo.com/about/

### Hyperface
- Official website: https://www.hyperface.co

### Wingify
- Official website: https://wingify.com/about

### Shiprocket
- Official website: https://www.shiprocket.in/about/

### Darwinbox
- Official website: https://darwinbox.com/about/

### Mfine
- Official website: https://www.mfine.co/about/

### Nykaa
- Official website: https://www.nykaa.com/sp/about/about
- Annual report (Falguni Nayar background)

### Unacademy
- Official website: https://unacademy.com/goal/about

### Zerodha
- Official website: https://zerodha.com/about/

### Dukaan
- Official website: https://mydukaan.io/about

### Open Financial Technologies
- Official website: https://open.money/about

### Zupee
- Official website: https://www.zupee.com/about

### Sprinklr
- Sprinklr India HQ: https://www.sprinklr.com/company/about-us/

### Byju's
- Press coverage used for founder background only

---

## Email Discovery Methodology

**Current status:** No founder emails are publicly discoverable in this dataset.

**Discovery process for each founder:**
1. Official company Contact page reviewed for listed individual emails.
2. Official company Team/About page reviewed.
3. Public blog author pages reviewed.
4. GitHub profile checked for public email.
5. Speaker biography pages checked.

**Result:** All 50 founder email records have `status: "Unknown"` and `email: null`.

This reflects reality — most Indian startup founders at this stage do not publish personal emails. The correct professional channel is LinkedIn outreach or the company's general contact form.

---

## Estimated Cost to Build 1,000-Founder Dataset

| Activity | Hours per founder | Rate assumed | Cost per 1,000 |
|---|---|---|---|
| Startup research | 0.25 hrs | $15/hr | $3,750 |
| Founder background research | 0.20 hrs | $15/hr | $3,000 |
| Email discovery attempt | 0.10 hrs | $15/hr | $1,500 |
| Data entry and QA | 0.15 hrs | $15/hr | $2,250 |
| **Total** | **0.70 hrs** | | **~$10,500** |

If a paid email discovery API (Hunter.io at ~$0.10/lookup) reduces the email discovery component:
- Email discovery: $100 instead of $1,500.
- Revised total: **~$9,100 per 1,000 founders**.

**Note on email verification cost:**
- Domain/MX verification: free (DNS lookup).
- SMTP mailbox verification: ~$5–$15 per 1,000 at NeverBounce or ZeroBounce.
- These costs only apply if emails are actually discovered — currently zero in this dataset.
