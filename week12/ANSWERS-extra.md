# Week 12 extra practice: answers (Campus Print Queue)

## 1. Why `202 Accepted`, and why not wait for the printing?
202 promises that the server has accepted the job and will work on it, not that it is done or that it will succeed. The `Location` header says where to check. If the request waited, a 20-page job would hold it open for about 16 seconds or more with jams, the user would be stuck, and a proxy could cut it off; the user might then send the job again and print it twice.

## 2. Why load the list after the stream opens, and why compare `version`?
If the page loaded the list first, any change between that answer and the stream opening would be lost, so a job could look stuck. With the stream open first, nothing is missed, but the list answer and the messages travel on different connections and can arrive out of order. Comparing `version` stops an older copy from replacing a newer one.

## 3. Why are SSE enough, and what would make you switch to WebSockets?
Only the server has news: the browser sends new and cancelled jobs with normal HTTP requests. SSE is plain HTTP, one-way, and `EventSource` reconnects by itself. I would switch to WebSockets for something two-way and frequent on one connection, such as a live chat with the print shop with typing indicators.

## 4. Why exponential backoff?
A problem often needs time to clear, so retrying at once usually fails again and uses up all the attempts. If a mail server is down and 200 jobs retry immediately and together, they flood it just as it tries to recover. Waiting longer each time lowers that load; adding a random delay (jitter) also stops the jobs retrying at the same moment.

## 5. The API restarts while 3 jobs are waiting. What changes with a real job queue?
The jobs live in memory, so all 3 are lost, the browsers show an empty list, and nobody is told. A queue such as BullMQ stores jobs in Redis, so they survive a restart (if Redis persists its data) and a worker picks them up again. It also provides retries, backoff and several workers, but a job interrupted halfway may run again, so the work must cope with that.
