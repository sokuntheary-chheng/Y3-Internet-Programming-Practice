import { ref } from "vue";
import { API_URL } from "./api";
import { useJobsStore } from "./stores/jobs";
import type { PrintJob } from "./types";

export type LiveStatus = "connecting" | "live" | "reconnecting";

// Only what we use of the browser's EventSource, so the tests can pass a fake one
export type LiveSource = Pick<EventSource, "addEventListener" | "close">;
export type SourceFactory = (url: string) => LiveSource;

const defaultFactory: SourceFactory = url => new EventSource(url);

// Opens the Server-Sent Events stream and keeps the jobs store up to date.
// Returns the connection status (for the badge) and a function that closes it.
export function startLive(createSource: SourceFactory = defaultFactory) {
  const jobs = useJobsStore();
  const status = ref<LiveStatus>("connecting");
  const source = createSource(`${API_URL}/jobs/stream`);

  // A whole job as JSON; the store keeps the newest version
  source.addEventListener("job", e => {
    jobs.upsert(JSON.parse((e as MessageEvent<string>).data) as PrintJob);
  });

  source.addEventListener("removed", e => {
    const { id } = JSON.parse((e as MessageEvent<string>).data) as { id: number };
    jobs.remove(id);
  });

  // Fires at first and after every reconnect. Loading now means no change can
  // slip between the list and the stream.
  source.addEventListener("open", () => {
    status.value = "live";
    void jobs.load();
  });

  // EventSource reconnects by itself
  source.addEventListener("error", () => {
    status.value = "reconnecting";
  });

  return { status, stop: () => source.close() };
}
