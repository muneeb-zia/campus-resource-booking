# Rendering decisions

Muneeb Ur Rehman Zia, FA23-BCS-110. Variant 0: resource = lab equipment, booking = loan.

| Page | Strategy | Reason |
| --- | --- | --- |
| `/` | **SSG** (`dynamic = 'force-static'`) | The text is the same for everyone and changes only when the code changes, so it is built once and served as a file. It also stays up when the API is down. |
| `/resources` | **SSR** (`dynamic = 'force-dynamic'`, fetch with `no-store`) | The result depends on `q` and `page`, and unit counts change with every loan. Caching each search would fill the cache with rarely reused pages and show old counts. |
| `/resources/[id]` | **ISR** (`revalidate = 60`, `generateStaticParams`) | Name, description and lab rarely change, so the page can be prebuilt and fast. Only the unit count changes. It is refreshed at most every 60 seconds, and at once with `revalidatePath` after a loan is made or updated on this site. An old count can never cause a wrong loan, because the API checks again and answers 409. |
| `/dashboard` | **Client Components** (`BookingForm`, `BookingList`) in a dynamic server shell | The list is private and has to react instantly: optimistic row, rollback, retry. TanStack Query does this in the browser. The shell runs on the server only to check the session. |
| `/staff` | **SSR** (`dynamic = 'force-dynamic'`) | Staff act on this list, so it must be current. Rendering on the server also lets the page check the staff role before any data is sent. Only the action buttons are a Client Component. |
| `/login` | **SSG** with a Client Component form | The page is the same for everyone. The form needs state and calls NextAuth from the browser. |
| 404 pages, `/forbidden` | **SSG** | Fixed text. |

## Related choices

- **The layout does not read the session.** Calling `auth()` in the root layout would read cookies and make every page
  dynamic, so SSG and ISR would be lost. The small `NavLinks` Client Component reads the session instead.
- **`/resources` has no `loading.tsx`.** It would also wrap `/resources/[id]`, and streaming sends the 200 status before
  `notFound()` runs. The list uses `<Suspense>` inside the page instead, so an unknown id returns a real 404.
- **The browser never gets the API token.** It stays in the encrypted, httpOnly NextAuth cookie. The browser calls this
  site's Route Handlers, and they add the token.
- **The middleware runs on Node.js** (`runtime: 'nodejs'`), because pino needs it.
- **Next.js 15, not 16**, as the lab manual requires. Version 16 renames middleware.
