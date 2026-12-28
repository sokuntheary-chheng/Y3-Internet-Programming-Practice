import { Header } from '@nestjs/common';

// Public data that can change at any moment (seat counts): the browser may keep
// a copy but must check with the server before using it. Express already adds an
// ETag, so the check costs a tiny 304 Not Modified when nothing changed.
export const Revalidate = () => Header('Cache-Control', 'no-cache');

// Personal data: never stored by the browser or any proxy on the way.
export const NoStore = () => Header('Cache-Control', 'private, no-store');
