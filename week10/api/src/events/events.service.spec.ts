import { Test } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EventsService } from './events.service.js';
import { createPrismaMock, type PrismaMock } from '../testing/prisma-mock.js';
import { anEvent, club, organiser } from '../testing/fixtures.js';

describe('EventsService', () => {
  let service: EventsService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const moduleRef = await Test.createTestingModule({
      providers: [EventsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(EventsService);
  });

  describe('findAll', () => {
    it('without filters: all events, soonest first', async () => {
      prisma.event.findMany.mockResolvedValue([]);
      await service.findAll();
      expect(prisma.event.findMany).toHaveBeenCalledWith({
        where: { category: undefined },
        orderBy: { startsAt: 'asc' },
      });
    });

    it('search looks in the title and the location, ignoring case and spaces around it', async () => {
      prisma.event.findMany.mockResolvedValue([]);

      await service.findAll({ search: '  lab  ', category: 'workshop' });

      expect(prisma.event.findMany).toHaveBeenCalledWith({
        where: {
          category: 'workshop',
          OR: [
            { title: { contains: 'lab', mode: 'insensitive' } },
            { location: { contains: 'lab', mode: 'insensitive' } },
          ],
        },
        orderBy: { startsAt: 'asc' },
      });
    });

    it('an empty search is no search', async () => {
      prisma.event.findMany.mockResolvedValue([]);

      await service.findAll({ search: '   ' });

      // Spaces only: no OR filter at all, otherwise "contains ''" matches all
      expect(prisma.event.findMany).toHaveBeenCalledWith({
        where: { category: undefined },
        orderBy: { startsAt: 'asc' },
      });
    });
  });

  describe('findOne', () => {
    it('returns the event, or 404 when it does not exist', async () => {
      const event = anEvent({ id: 2 });
      prisma.event.findUnique.mockResolvedValue(event);
      await expect(service.findOne(2)).resolves.toEqual(event);

      prisma.event.findUnique.mockResolvedValue(null);
      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  it('create sets the organiser from the logged-in user', async () => {
    prisma.event.create.mockResolvedValue(anEvent());
    const dto = {
      title: 'Pitch Night',
      category: 'social' as const,
      startsAt: '2026-12-01T18:00:00.000Z',
      location: 'Student Hall',
      capacity: 50,
    };

    await service.create(dto, organiser);

    expect(prisma.event.create).toHaveBeenCalledWith({
      data: { ...dto, organiserId: organiser.id },
    });
  });

  describe('update and remove: only the event’s own organiser', () => {
    it('the owner may update', async () => {
      prisma.event.findUnique.mockResolvedValue(anEvent({ organiserId: 1 }));
      prisma.event.update.mockResolvedValue(anEvent({ title: 'New title' }));

      await service.update(2, { title: 'New title' }, organiser);

      expect(prisma.event.update).toHaveBeenCalledWith({
        where: { id: 2 },
        data: { title: 'New title' },
      });
    });

    it('another organiser gets 403 and nothing is written', async () => {
      prisma.event.findUnique.mockResolvedValue(anEvent({ organiserId: 1 }));

      await expect(service.update(2, { title: 'Hijack' }, club)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(service.remove(2, club)).rejects.toThrow(ForbiddenException);
      expect(prisma.event.update).not.toHaveBeenCalled();
      expect(prisma.event.delete).not.toHaveBeenCalled();
    });

    it('a missing event is 404 before any ownership check', async () => {
      prisma.event.findUnique.mockResolvedValue(null);

      // 404, not 403: the service never got as far as comparing organisers
      await expect(service.update(99, { title: 'x' }, club)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.remove(99, club)).rejects.toThrow(NotFoundException);
      expect(prisma.event.update).not.toHaveBeenCalled();
      expect(prisma.event.delete).not.toHaveBeenCalled();
    });

    it('the owner may remove', async () => {
      prisma.event.findUnique.mockResolvedValue(anEvent({ organiserId: 1 }));

      await service.remove(2, organiser);

      expect(prisma.event.delete).toHaveBeenCalledWith({ where: { id: 2 } });
    });
  });
});
