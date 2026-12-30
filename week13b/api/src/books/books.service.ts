import { Injectable, NotFoundException } from '@nestjs/common';
import type { SQLInputValue } from 'node:sqlite';
import { Database } from '../db/database.js';
import {
  type BookDetail,
  type BookRow,
  type BookSummary,
  type Page,
  toBookSummary,
} from './book.js';
import type { ListBooksQuery } from './dto/list-books.query.js';

@Injectable()
export class BooksService {
  constructor(private readonly db: Database) {}

  list(query: ListBooksQuery): Page<BookSummary> {
    const { page, pageSize } = query;
    const where: string[] = [];
    const params: SQLInputValue[] = [];
    if (query.genre) {
      where.push('b.genre = ?');
      params.push(query.genre);
    }
    if (query.q) {
      where.push('b.title LIKE ?');
      params.push(`%${query.q}%`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    // Query 1: how many books match
    const { total } = this.db.get<{ total: number }>(
      `SELECT count(*) AS total FROM books b ${whereSql}`,
      ...params,
    )!;

    // Query 2: one page of books
    const rows = this.db.all<BookRow>(
      `SELECT b.id, b.title, b.genre, b.year, b.authorId, a.name AS authorName
       FROM books b
       JOIN authors a ON a.id = b.authorId
       ${whereSql}
       ORDER BY b.title, b.id
       LIMIT ? OFFSET ?`,
      ...params,
      pageSize,
      (page - 1) * pageSize,
    );

    const items = rows.map(toBookSummary);

    return { items, total, page, pageSize };
  }

  findOne(id: number): BookDetail {
    const row = this.db.get<BookRow & { summary: string; copies: number; reserved: number }>(
      `SELECT b.id, b.title, b.genre, b.year, b.authorId, a.name AS authorName,
              b.summary, b.copies,
              (SELECT count(*) FROM reservations r WHERE r.bookId = b.id) AS reserved
       FROM books b
       JOIN authors a ON a.id = b.authorId
       WHERE b.id = ?`,
      id,
    );
    if (!row) throw new NotFoundException(`No book with id ${id}`);
    return {
      ...toBookSummary(row),
      summary: row.summary,
      copies: row.copies,
      available: row.copies - row.reserved,
    };
  }

  genres(): { name: string; count: number }[] {
    return this.db.all(
      'SELECT genre AS name, count(*) AS count FROM books GROUP BY genre ORDER BY genre',
    );
  }
}
