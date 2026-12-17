// @vitest-environment node

import { err, ok } from 'neverthrow';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { getMatchedCvOfferService } from '../dal/services';

const get = vi.hoisted(() => vi.fn());
vi.mock('../dal/api', () => ({ jobOffersApiClient: { get } }));

const id = '1c98a2c2-df61-46f2-bcce-a240d584cd2d';
const otherId = '710edc86-df1c-4c54-a739-31edbf0cf6ee';
const offer = {
  id,
  title: 'Analityk danych',
  companyName: 'Przykład',
  country: 'Polska',
  description: '<p>SQL &amp; Python</p>',
  plainTextDescription: 'SQL & Python',
  category: 'Data',
  skills: ['SQL'],
  isActive: true,
};
const matches = ok({
  data: [
    {
      careerPathName: 'Analityk',
      matchedOffers: [{ id, title: offer.title, descriptionPreview: 'Skrót', source: 'SolidJobs' }],
    },
  ],
});

afterEach(() => {
  get.mockReset();
});

describe('Transferring a matched job to the CV creator', () => {
  it('checks current matches first and exposes only the editable text and source', async () => {
    get.mockResolvedValueOnce(matches).mockResolvedValueOnce(ok({ data: offer }));
    const result = await getMatchedCvOfferService(id.toUpperCase());
    expect(get.mock.calls).toEqual([
      ['/matching/my-recommendations/detailed', { cache: 'no-store' }],
      [`/${id}`, { cache: 'no-store' }],
    ]);
    expect(result).toEqual(
      ok({
        id,
        title: offer.title,
        companyName: offer.companyName,
        sourceLabel: 'SOLID.Jobs',
        description: 'SQL & Python',
        previewOnly: false,
      })
    );
  });

  it('never requests details for an invalid or unmatched identifier', async () => {
    expect(await getMatchedCvOfferService('foo')).toMatchObject({
      error: { type: 'OfferUnavailable' },
    });
    expect(get).not.toHaveBeenCalled();
    get.mockResolvedValueOnce(matches);
    expect(await getMatchedCvOfferService(otherId)).toMatchObject({
      error: { type: 'OfferUnavailable' },
    });
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('labels incomplete text when an older API only provides HTML and a preview', async () => {
    get
      .mockResolvedValueOnce(matches)
      .mockResolvedValueOnce(ok({ data: { ...offer, plainTextDescription: undefined } }));
    expect(await getMatchedCvOfferService(id)).toMatchObject({
      value: { description: 'Skrót', previewOnly: true },
    });
  });

  it.each([
    [ok({ data: { ...offer, isActive: false } }), 'OfferUnavailable'],
    [
      err({ type: 'NotFoundError', details: { errorCode: 'JOB_OFFER_NOT_FOUND' } }),
      'OfferUnavailable',
    ],
    [err({ type: 'UnauthorizedError' }), 'Unauthorized'],
    [err({ type: 'ServiceUnavailableError', details: { status: 503 } }), 'GenericApiError'],
    [ok({ data: { ...offer, id: otherId } }), 'GenericApiError'],
    [ok({ data: { id } }), 'GenericApiError'],
  ] as const)('handles details response %# as %s', async (response, type) => {
    get.mockResolvedValueOnce(matches).mockResolvedValueOnce(response);
    expect(await getMatchedCvOfferService(id)).toMatchObject({ error: { type } });
  });
});
