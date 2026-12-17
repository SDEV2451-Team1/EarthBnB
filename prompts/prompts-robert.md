# AI Usage - Robert

## Tools Used

- List the AI tools you used here, for example:
  - Gemini
  - Copilot Chat
  - Continue
  - Cline
  - Antigravity

## Prompts Used

Group your prompts by feature or functionality, and provide the specific prompts you used for each. For example:

### Issues and Project setup

- Give me a file titled issues.json with all these issues formatted for upload to GitHub's REST API:  
  the

Backend
Setup & Configuration

- [ ] Fix UserProfile admin error ('UserProfile' object has no attribute 'user')
- The rest of the todo.md...

The result of the prompt is in issues.json

Give me a powershell script to upload issues.json to github

### PR Reviews

- I appear to have lost some of the documentation that I had added for PR Reviews that I used AI for. When I did use AI to review because there was no presentation component or what was being implemented was a hook or API then I asked Copilot Chat: "Review this PR. What matches the spec, goes against the spec and is missing from the spec." I took the output as advice more than anything informing my feedback.
- PR #125 is an example of AI assisted PR review.
- Most of my PRs were reviewed both by myself directly and a similar AI prompt.

### HostDetailsPage

/plan Let's plan out how we're going to implement the HostDetailsPage that will have the route /host/:id and is described within the README.md. If there's a component that is not yet implemented ensure that you do not create it, as we're working on just the HostDetailsPage. If there's a required component create mock data to help with the display of the structure.

Implement it

Let's refactor this page to use the protectedRoute for !user and inappropriate isWrongUser

### AddListingPage

/plan AddListingPage.
Protect the route within ProtectedRoute.jsx
Add the protected route to app.jsx.
If any hook/component/api/backend feature is missing create mock test data.
Prefer the README specs over the description in todo.md.

---

I had Copilot Chat implement the changes, then the thought occurred to me that all I have in the task is the page and that the page is just a presentational component for the form. Copilot implemented the form but as Shaun is doing the form I just left commented out the import and calling of the form and he can uncomment those lines once he's implemented the form itself.

### PropertyDetailsPage

/plan Let's implement the PropertyDetailsPage.
If a required component/hook/API hasn't been implemented use mockdata

Verify the plan and implementation

Refactor the PropertyDetailsPage to have an appearance like this mockup

I'm seeing the text as white on white. Fix it

### Frontend Test Suite

Let's go through README 10.2 and set up frontend tests using Vitest and React Testing Library. Ensure the libraries are installed.
Create tests for all components and hooks

- To Antigravity:
  Look through Readme item 10.2 Find the frontend test suite that has been setup and evaluate on a scale of 0-100 in terms of completeness and coverage

- To Copilot:
  "Refactor the testsuite with this feedback:

### **Strengths (+75)**

1. **Broad UI & Hook Breadth:** Every hook (`src/hooks/`, 8/8), context (`src/contexts/`, 3/3), page (`src/pages/`, 4/4), and UI component (`src/components/`, 14/14, with `DrawerLayout` exercised via `MainLayout`) is touched by at least one test.
2. **Good Component Behavior Assertions:** Tests verify real user interactions, role-based access control (`ProtectedRoute`, `HostDetailsPage`), loading/error/empty states (`SearchResults`, `HostStatsSection`, `HostDetailsPage`), form validation (`SearchPropertiesForm`, `BookingForm`), and `localStorage` persistence.
3. **Clean Test Infrastructure:** Reusable `renderWithApp` / `renderHookWithApp` wrappers and `afterEach` cleanup/localStorage reset keep tests isolated and fast.

---

### **Gaps & Deductions (-25)**

1. **API Layer & Utilities Untested (-10 pts):** All 6 modules in `src/api/` (`client.js`, `auth.js`, `bookings.js`, `hosts.js`, `properties.js`, `tokenStorage.js`) are mocked out in tests, and formatErrors.js has no tests. Token refresh, auth header injection, query serialization, and error formatting are unverified.
2. **Happy-Path Bias & Missing Error Branches (-7 pts):** Hook and context tests mostly cover success paths—e.g., `useCreateBooking` failure responses, `PropertyStatusDropdown` API errors, `BookingForm` invalid date ordering, and `AuthContext` login failure / refresh failure are not tested.
3. **Shallow Coverage on `AddListingPage` & `App` Routes (-5 pts):** pages.test.jsx only checks that `Navbar` links render on `AddListingPage`, and app.test.jsx only tests `/` and `/login` (not `/hosts/:id` or `/listings/add`).
4. **No Frontend Coverage Reporting (-3 pts):** No coverage provider (e.g., `@vitest/coverage-v8`) or `test:coverage` script is configured in package.json to measure exact statement/branch coverage.
   _(Note: Under related item **10.2.6**, `npm run lint` currently fails with 4 ESLint errors across AuthContext.jsx, NotificationContext.jsx, and AddListingPage.jsx.)_"

### Testing

- Review this PR and explain the logic that is being tested and whether you identify any gaps or missing edgecases

- Examine the current frontend test suite and identify gaps especially be concerned with components/forms/pages/hooks that are not tested. Once the gaps/components/forms/pages/hooks are identified update the frontend test suite to test those parts of the frontend.

### Documentation

- Can you find the definition of what constitutes an overlap in bookings for this project?

- Should the overlap definition be documented in DOCUMENTATION.md?

- Create a new issue for adding the overlap definition to DOCUMENTATION.md

### Styling

- Explain why the text on PropertyDetailsPage is dark on white but most other pages/components/forms have white text on white background

- Help select a daisyui theme that matches the project

### Search Filters Update

- Update the Search Filter to update onPointerUp and onKeyUp while refactoring so the bar has $1000 max price per night

### Deployment

- I had a conversation with Gemini on how to deploy the app. It guided me through much of the configuration and provider selection. I found a couple databases on Neon that I had created in semester one.
