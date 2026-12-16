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
###
