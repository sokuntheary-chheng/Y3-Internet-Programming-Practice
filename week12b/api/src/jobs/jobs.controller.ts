// The imports you need for the TODOs are already here.
import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Res,
  Sse,
  type MessageEvent,
} from '@nestjs/common';
import type { Response } from 'express';
import type { Observable } from 'rxjs';
import { CreateJobDto } from './dto/create-job.dto.js';
import { JobEvents } from './job-events.js';
import { JobsStore } from './jobs.store.js';
import { PrintWorker } from './print-worker.js';
import type { PrintJob } from './print-job.js';

@Controller('jobs')
export class JobsController {
  constructor(
    private readonly store: JobsStore,
    private readonly worker: PrintWorker,
    private readonly events: JobEvents,
  ) {}

  @Get()
  list(): PrintJob[] {
    return this.store.all();
  }

  // Must stay above ':id', or "stream" would be read as an id
  @Sse('stream')
  stream(): Observable<MessageEvent> {
    return this.events.stream();
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number): PrintJob {
    const job = this.store.get(id);
    if (!job) throw new NotFoundException(`No print job ${id}`);
    return job;
  }

  // 202 Accepted: the job is taken, but not printed yet
  @Post()
  @HttpCode(202)
  create(
    @Body() dto: CreateJobDto,
    @Res({ passthrough: true }) res: Response,
  ): PrintJob {
    const job = this.store.add(dto.fileName, dto.pages);
    res.location(`/jobs/${job.id}`);
    // Copy before waking: the worker starts at once and changes the job
    const answer = { ...job };
    this.worker.wake(); // not awaited
    return answer;
  }

  // Only a job that has not started printing can be cancelled
  @Delete(':id')
  @HttpCode(204)
  cancel(@Param('id', ParseIntPipe) id: number): void {
    const job = this.get(id); // 404 if there is no such job
    if (job.status !== 'queued') {
      throw new ConflictException(`Print job ${id} is already ${job.status}`);
    }
    this.store.remove(id);
  }
}
