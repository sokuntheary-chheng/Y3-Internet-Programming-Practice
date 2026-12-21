# Week 11 answers

## 1. Why do findMany and count run in one transaction? What could go wrong if they did not?

A transaction gives both queries the same consistent view of the database. Without it, someone could create or delete an event between the two queries, so `total` would not match the `items` I return. The page could then show a wrong number of pages, or the last page could be empty or miss a row.

## 2. A client sends sort=passwordHash. What would happen without the @IsIn check?

The value goes straight into `orderBy: [{ [sort]: order }]`, so the client chooses which column the database sorts by. Prisma would throw an error for an unknown column (a 500), and for a real but private column the order of the results would leak information about its values. `@IsIn(SORT_FIELDS)` allows only `startsAt`, `title` and `createdAt`, so any other value is refused with 400 before it reaches the database.

## 3. Name three ways to tell a file's type: the file name, the Content-Type header, the first bytes. Which can the client fake, and which does our API trust?

The client can fake the file name and the `Content-Type` header, because both are just text it chooses (a text file can be called `photo.png` with `image/png`). The first bytes (the magic number) are in the file itself, so they are much harder to fake without changing the file. Our API trusts only the first bytes: `ParseFilePipeBuilder` reads them to decide the type, and `ImageStorage` then picks the extension itself from that type.

## 4. Why does the request logger not log request bodies or the Authorization header?

Bodies contain passwords (login, register) and personal data, and the `Authorization` header holds the login token. Log files are kept, copied and read by more people than the database, and anyone who reads a token in a log can act as that user until it expires. The logger writes only the method, path, status and time, which is enough to debug without storing secrets.

## 5. The search box waits 300 ms before it asks the server, and the store ignores out-of-date answers. Describe the bug each one prevents.

The 300 ms wait (debounce) prevents sending one request per key press: typing "lab" would send three requests, and the server and network would do work nobody needs. The `latest` counter in the store prevents a race: the answer for "la" can arrive after the answer for "lab", and without the check the list would show results for the old text while the box shows the new one. Only the answer to the newest request is shown.
