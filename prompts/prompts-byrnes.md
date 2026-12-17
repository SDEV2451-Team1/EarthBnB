# AI Usage - Byrnes

## Tools Used

- Gemini

## Prompts Used

Group your prompts by feature or functionality, and provide the specific prompts you used for each. For example:

### Issues and Project setup

### General Use

- Write my PR for this feature using this template.

```
PR Title
Banch name

PR Description
Summary
<1–2 sentence summary of what this PR implements or fixes.>

Closes #

Changes
<path/to/file>:
-
-
-

Verification
<How it was checked/tested (e.g., python manage.py check, Postman test, etc.)>

Notes
<Optional: any dependencies, follow-up work, or context for reviewers>
```

- Used to sanity check/confirm understanding PR reviews
- Used to build issues for bug fixes.

### PropertyViewSet, CreateUpdatePropertySerializer & Property URLs (Issue #19)

- I'm working on issue #19. [backend] PropertyViewSet with per-action serializer and permission selection as part of this issue, I will also have to create a CreateUpdatePropertySerializer.
  1. First, read serializers.py, models.py, views.py, and permissions.py, so you understand the current code.
  2. Before editing anything, explain your plan in plain language and list the exact files you plan to create or modify.
  3. Keep changes strictly scoped to this issue.
     - Do not implement other issues or extra features that weren't asked for.
     - Do not add new packages, dependencies, or edit unrelated files like models, migrations, or settings without asking first.
     - Reuse existing code/helpers where possible.
  4. If anything this issue depends on is missing from my branch, stop and tell me before we're writing workarounds.
  5. Finally, after I approve and you make the edits, tell me how to test and verify.
- Looking through, it does seem like there is no issue for URLs. I will say that URLs are in scope and need to be updated appropriately. Please rework the plan, keeping to the same rules, with URLs added as in scope.
- Small question. Why are we allowing bedrooms to be zero?
- Can you re-explain the tests, assuming I'm using Postman?
- Okay, create my commit message and PR.

### Property Filtering via django-filter (Issue #20)

- I'm working on an issue #20 - [backend] Filtering via django-filter - Filtering via django-filter: city, country, property_type, status, min_price, max_price, bedrooms, max_guests, amenities (AND logic), host (by id)
  1. First read models.py, filters.py, views.py, settings.py, and requirements.txt to understand the code
  2. Before editing anything explain your plan in plain language and list the exact files you plan to create or modify
  3. Keep changes strictly scoped to this issue:
     - Do not implement other issues or extra features that weren't asked for
     - Do not add new packages/dependencies or edit unrelated files (like models, migrations, or settings) without asking first.
     - Reuse existing code/helpers where possible
  4. If anything this issue depends on is missing from my branch, stop and tell me before writing workarounds.
  5. After I approve and you make the edits, tell me how to test and verify it. For CRUD tests I use Postman.
- Okay, you are good to go to install the Django filter and update the requirements and settings.

### AI Tooling & Prompt Logging Skill

- Create a personal Antigravity skill (`log-prompts` in `~/.gemini/config/skills/log-prompts/SKILL.md`) that only runs when I ask to log prompts, collects the coding, debugging, and documentation prompts from the current session, groups them under a new or existing `### <Feature Name>` heading, and asks before appending them to `prompts/prompts-byrnes.md`.

-Help me build a concise AGENTS.md project context document for the repository root so any new AI session understands EarthBnB. Include an overview of the tech stack, a summary of the core requirements from README.md and booking_project_backend/README.md, the repository structure, Windows PowerShell commands, our Git branch and PR workflow, and my working preferences (explain code in plain language and ask before editing files)

### BookingSerializer Validation & Pricing (Issue #27)

- I'm working on issue number 27. BookingSerializer validates dates, guest count vs. max_guests, no overlapping bookings; computes nightly_rate, num_nights, subtotal, total_price. Please read models.py, serializers.py and the README to get an understanding of the code.
- [Quoted: "Back-to-back stays (one guest checks out the same day another checks in) are allowed."] There should be no overlap at all. There is not allowed to be. Back-to-back stays. please fix the plan and tell me what it is
- [Quoted: "Pricing computation (create)..."] Is this not handled in models? Am I missing something here?
- I need to check I understand what's being said here. Currently, the way it's set up, if a new post is made, the calculation will happen in the booking model. And if, for some reason, a booking is edited, it won't recalculate it. What problems could arise if I keep things as they are?

### Availability Filter (Issue #22)

- I'm working on issue 22. Availability filter - excludes properties with overlapping pending/confirmed bookings for requested check-in/check-out dates. First to get an understanding of the code, read models.py, filters.py, and views.py.
- I do think that, with edge case number one, returning a 400 Bad Request validation error is perfect if check-in is after check-out. And option A of returning a bad request saying both check-in and check-out are required, if only one date is provided, is probably the best because it requires hitting a button to initialize it in the first place.
- Back-to-back same-day turnover should be excluded. If any date overlaps with a date that has already been booked, it should be excluded.
- When you say property 30, 9, or 25, do you mean that specific ID?
- I went to test at http://127.0.0.1:8000/api/v1/properties/?check_in=2026-05-15&check_out=2026-05-20 in Postman. Every single property is there.

### Property Search Filter (Issue #23)

- I'm now working on issue number 23. Search filter - title, description, city, country (case-insensitive) Please read filters.py, view.py, and models.py to get an understanding of the code.
- Sounds good. Let's implement a search filter from the REST framework.

### Property Pagination (Issue #21)

- I'm working on an issue #21 - PropertyPagination 10 results per page please read views.py and pagination.py to get an understanding of the code.
- Unless the README says otherwise (and I don't see that being the case), then we're sticking to a page size of 10. If you do check the README and it does say otherwise, let me know. Otherwise, feel free to go ahead.

### PropertyViewSet Tests (Issue #29)

- I am now working on issue number 29. The task is test_property_viewset.py list (no filters), all filter types, retrieve, create, update, partial update, delete. I want to do both happy and unhappy paths.

### Project Documentation (Issue #78)

- I'm now working on issue 78. The task is - DOCUMENTATION.md instructions for running the backend (venv, pip install, migrate, runserver) and frontend (npm install, npm run dev); environment variables (VITE_API_URL). Please do your best to keep language clear and free of extraneous or superfluous adjectives.
- Work under the assumption that both the env for frontend and backend are set up, and change the documentation with that assumption.
- This is everything that it should contain. It needs to be changed to contain:
  - Project overview and description
  - Technology stack (Backend: Django, DRF, JWT; Frontend: React, Vite, TanStack Query)
  - Instructions for running the backend: creating and activating virtual environment, installing dependencies, running migrations, creating a superuser, starting the development server
  - Instructions for running the frontend: installing dependencies via npm, setting environment variables (VITE_API_URL), starting the development server
  - API documentation showing: authentication endpoints, property endpoints with filter parameters, booking endpoints
  - Frontend setup instructions
  - Instructions for running the test suite

### Explain .env and .env.example.

- Explain .env and .env.example to me, and how I would go about setting this up, along with any changes I need to make in settings.py.

### Property Search Filter Tests (Issue #30)

- I'm working on issue number 30: search filter tests. the task is - Search filter tests - title, description, city, country (match, no-match, case-insensitive, multi-match) please plan for happy path and unhappy path tests.

### Booking Overlap Documentation (Issue #181)

- I'm now working on issue 181. Document booking overlap definition in DOCUMENTATION.md. The issue text states:
  - Summary: Document the booking overlap definition used by the availability filter and booking serializer in `DOCUMENTATION.md`.
  - Requirements:
    - Add the overlap formula: `requested_check_in <= existing_check_out` and `requested_check_out >= existing_check_in`
    - State that only `pending` and `confirmed` bookings count as conflicts.
    - State that overlap boundaries are inclusive, so same-day turnover is not allowed.
    - State that `check_out` must be after `check_in`.
    - Clarify that `cancelled` and `completed` bookings do not conflict.
  - Verification:
    - Review the documentation for consistency with `booking_project_backend/booking_app/filters.py` and `booking_project_backend/booking_app/serializers.py`.
    - Confirm the documented rules match the booking overlap tests.
  - Help me update documentation with this.
- This looks good. Just don't forget to add the short links like it says in point 2.

### Public User Registration Endpoint (Registration Issue #1)

- Im working on this issue, issue 1 of Earthbnb_registration. Add public user registration endpoint # 1
  - Goal: Implement the public account-creation API required by the registration challenge.
  - Work:
    - Add `POST /api/v1/auth/register/` to the auth URL configuration.
    - Validate required `username`, `email`, `password`, and `role` fields; allow only `guest` and `host` roles.
    - Reject duplicate usernames and emails and return useful field-level errors for invalid input.
    - Create users through Django's password-hashing flow; never return the password.
    - Return a safe user profile on success (for example: `id`, `username`, `email`, and `role`) with `201 Created`.
  - Acceptance criteria:
    - A valid guest or host request creates a user with a hashed password.
    - Missing/invalid fields and duplicate username/email requests return `400` validation responses.
    - Public registration cannot create an admin account, and the response does not expose password data.
- Don't do tests, as tests is a separate issue.
### Add Amenities to Add Listing Form

- I just found that you currently can't add amenities to the listing in the Add Listing form. Please help me build a plan to fix this.
- Don't implement yet. To make sure I understand, this would create a selection of amenities from the amenities that exist in the data from the loading of properties. You then, using the amenity serializer and the amenity model, allow you to get the amenities, which allow it to be allowed for searching later or filtering later.
  - Adds an amenities route, which I'm not sure is necessary.
  - It would do a backend test for a list of amenities.
  - Update the API doc, which makes sense.
  - In the frontend, it would do the fetch to fetch the amenities from the backend.
  - Would use the amenities to allow amenities to be queried, as well as loading them from the backend.
  - I would update the add listing form, which would have a section to select amenities based off of the amenity IDs, just like checkboxes or something, which you are fetching from the backend.
  - It would show a loading while the amenities are loading, but an empty message if none exist, and a warning if the fetch fails.
  - It would add amenities into the creation of the property payload, just to make sure that property payload would be able to be handled if you did add selected amenities into it.
  - You would add tests for all of the frontend amenities.
  Does that sound correct?
- [Quoted: "README.md: Documented GET /api/v1/amenities/, GET /api/v1/amenities/{id}/, and the optional \"amenities\" array on property creation/updates."] This is the wrong README. Remove it from here and add it to the DOCUMENTATION.md.
- I guess that kind of makes sense. It's in both, so you can add it back to the README.
- What is a good branch name for adding amenities and implementing this plan?
- give me an issue with all of this.

### Bug Fixes, Cleanup & Frontend Test Review

- Help me fix these issues.
  - Functional / Data Issues:
    - Shared `filters.page` between Home Page and Host Dashboard (`HostDetailsPage.jsx`, `useHostProperties.js`): If you browse to Page 2+ on Home Page and then open "My Host Profile" (when the host only has 1 page of listings), `/api/v1/properties/host_properties/?page=2` returns 404 and displays an error until you click a status tab.
    - Host Dashboard cache not invalidated after creating a listing (`useProperties.js`): `createPropertyMutation` only invalidates `['properties']`, not `['host-properties']` or `['host-stats']`, so redirecting back to `/hosts/:id` after adding a listing can show stale listings/stats until refetched.
    - `host_stats` includes cancelled bookings (`views.py`): `recent_bookings` doesn't exclude `status="cancelled"`, so cancelled bookings currently count toward `bookings_last_30_days` and `earnings_last_30_days`. (Using `Decimal("0.00")` instead of `Decimal(0.00)` also keeps formatting consistent.)
  - Minor Cleanup:
    - `BookingViewSet` (`views.py`): Uses `ModelViewSet` (allowing PUT/PATCH/DELETE), while docs only specify GET and POST.
    - `core/admin.py`: Uses `admin.site.register(UserProfile)` instead of `UserAdmin`, so users created via Django Admin don't get hashed passwords.
    - Unused props/imports: `AddListingPage.jsx` passes `onSuccess`/`onError` that `AddListingForm` ignores, and `core/views.py` has an unused `AllowAny` import.
- [Quoted: "Decouple Host Dashboard pagination & status from Home Page search filters..."] Don't do this part because someone else is working on it. Also, check that the frontend tests all make sense and work correctly first, and remake a plan including them and excluding the pagination.
- Apparently, I need to create an issue for this.

### Edit Property Page Challenge (Issues #1–#5)

- I need issues for the edit property page challenge.
- [Quoted: "Optional Issue 6 (If Editing Amenities Is In Scope)..."] When you say "if editing amenities is in scope," do you mean editing the amenities themselves or editing which amenities the property has?
- Okay, I want you to look at the PR for the fork Earthbnb_Amenities and remake this plan with the assumption that that is merged into main.
- Okay, give me these in an easy copy-pasteable format.
- Give me a branch for issue 1.
- I want to branch off of Edit Property Main.
- Okay, now start on issue 1.
- Commit message and PR for issue 1, please.
- okay new branch for issue 2
- I want you to branch off of `editproperty` main and just treat `editproperty`, or the first branch, as something that has already been merged.
- Yes, start on issue 2.
- Yes, make sure there's a note at the top. Talking about how number one needs to be merged first
- Accidentally created the pull request on the main instead of the fork. How do I create the pull request on the fork after closing the request on the main?
- okay now onto the branch for issue 3
- This looks good. Just making sure that you're taking into account the first two PRs.
- okay now issue 4
- it looks good do both
- Okay, now start on issue 5, the final one.
- Okay, everything, all four, should be merged now.

### Registration Endpoint Tests (Registration Issue #2)

- I'm working on the issue for registration of add registration endpoint tests #2 the task test text is as follows:
  - Cover successful registration for both guest and host roles.
  - Verify the created password is hashed and is not included in the response.
  - Cover missing/invalid fields, unsupported roles, and duplicate usernames/emails.
  - Verify only the intended HTTP method is accepted if this is not already covered.
  - Please build tests for both happy and unhappy paths.
- Okay, how do I pull a fork main down?
- Oh, I misunderstood. You can go ahead and import `allow any` in core views.py.
