/**
 * CMS-only seed for the public marketing documents.
 *
 * Run with: npm run cmsseed
 * This seed only manages CMS documents, sections, and section items.
 */

import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  CmsDocumentStatus,
  Prisma,
  PrismaClient,
} from '../src/generated/prisma/client.js';

type ItemSeed = {
  position: number;
  content: Prisma.InputJsonObject;
};

type SectionSeed = {
  key: string;
  type: string;
  position: number;
  content: Prisma.InputJsonObject;
  imageUrl?: string | null;
  imagePublicId?: string | null;
  items?: ItemSeed[];
};

type DocumentSeed = {
  key: string;
  title: string;
  sections: SectionSeed[];
};

const cmsDocuments: DocumentSeed[] = [
  {
    key: 'about-us',
    title: 'About Us',
    sections: [
      {
        key: 'introduction',
        type: 'content',
        position: 1,
        content: {
          badge: 'About Tech Haven',
          heading: 'Technology That',
          highlightedHeading: 'Moves You Forward',
          description:
            'Discover technology designed to make everyday life easier, more productive, and more connected. At Tech Haven, we bring carefully selected products and helpful service together in one place.',
        },
      },
      {
        key: 'who-we-are',
        type: 'content',
        position: 2,
        content: {
          badge: 'Who We Are',
          heading: 'Your Trusted',
          highlightedHeading: 'Technology Partner',
          description:
            'Tech Haven is an online destination for practical, reliable technology. We help customers explore products that suit their needs and make confident purchasing decisions.',
          secondaryDescription:
            'Our team focuses on product quality, clear information, and responsive customer support throughout the shopping experience.',
        },
        items: [
          { position: 1, content: { title: 'Carefully Selected Products' } },
          { position: 2, content: { title: 'Helpful Customer Support' } },
          {
            position: 3,
            content: { title: 'A Convenient Shopping Experience' },
          },
        ],
      },
      {
        key: 'core-values',
        type: 'list',
        position: 3,
        content: {},
        items: [
          {
            position: 1,
            content: {
              title: 'Quality & Trust',
              description:
                'We focus on reliable products and clear information so customers can shop with confidence.',
            },
          },
          {
            position: 2,
            content: {
              title: 'Customer First',
              description:
                'We put customer needs at the center of our decisions and aim to provide helpful support.',
            },
          },
          {
            position: 3,
            content: {
              title: 'Innovation',
              description:
                'We keep exploring useful technology and better ways to serve our customers.',
            },
          },
          {
            position: 4,
            content: {
              title: 'Community',
              description:
                'We aim to build lasting relationships through dependable service and a positive experience.',
            },
          },
        ],
      },
      {
        key: 'mission-vision',
        type: 'list',
        position: 4,
        content: {},
        items: [
          {
            position: 1,
            content: {
              title: 'Our Mission',
              description:
                'To make useful technology accessible through carefully selected products and dependable customer service.',
            },
          },
          {
            position: 2,
            content: {
              title: 'Our Vision',
              description:
                'To become a trusted technology shopping destination known for quality, convenience, and customer care.',
            },
          },
        ],
      },
      {
        key: 'why-choose-us',
        type: 'list',
        position: 5,
        content: {},
        items: [
          {
            position: 1,
            content: {
              title: 'Trusted Product Selection',
              description:
                'Explore a considered range of technology products selected with practical customer needs in mind.',
            },
          },
          {
            position: 2,
            content: {
              title: 'Customer-Focused Support',
              description:
                'Get assistance from a team that aims to make your shopping experience clear and convenient.',
            },
          },
          {
            position: 3,
            content: {
              title: 'Convenient Shopping',
              description:
                'Browse products and find the information you need in one accessible online store.',
            },
          },
        ],
      },
    ],
  },
  {
    key: 'home',
    title: 'Home',
    sections: [
      {
        key: 'carousel',
        type: 'carousel',
        position: 1,
        content: {},
      },
      {
        key: 'new-collection',
        type: 'list',
        position: 2,
        content: {},
      },
      {
        key: 'category',
        type: 'list',
        position: 3,
        content: {},
      },
    ],
  },
  {
    key: 'contact-us',
    title: 'Contact Us',
    sections: [
      {
        key: 'get-in-touch',
        type: 'content',
        position: 1,
        content: {
          emailTitle: 'Email Us',
          emailDescription: 'Send us your questions and we will be happy to help.',
          email: 'support@techhaven.com',
          phoneTitle: 'Call Us',
          phoneDescription: 'Contact our team during business hours.',
          phone: '+95 9 123 456 789',
          addressTitle: 'Visit Us',
          addressDescription: 'Our team is based in Yangon, Myanmar.',
          address: 'Yangon, Myanmar',
          businessHoursTitle: 'Business Hours',
          businessHoursDescription: 'We are available during the following hours.',
          workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          openingTime: '08:30',
          closingTime: '17:00',
        },
      },
    ],
  },
  {
    key: 'site-settings',
    title: 'Site Settings',
    sections: [
      {
        key: 'header',
        type: 'image',
        position: 1,
        content: { alt: 'Tech Haven Logo' },
        imageUrl: null,
        imagePublicId: null,
      },
    ],
  },
  {
    key: 'footer',
    title: 'Footer',
    sections: [
      {
        key: 'description',
        type: 'content',
        position: 1,
        content: {
          description:
            'Tech Haven brings you carefully selected technology products, helpful customer support, and a convenient online shopping experience.',
        },
      },
      {
        key: 'support-links',
        type: 'list',
        position: 2,
        content: {},
        items: [
          {
            position: 1,
            content: {
              name: 'Home',
              destinationType: 'internal',
              pageKey: 'home',
            },
          },
          {
            position: 2,
            content: {
              name: 'Products',
              destinationType: 'internal',
              pageKey: 'products',
            },
          },
          {
            position: 3,
            content: {
              name: 'About Us',
              destinationType: 'internal',
              pageKey: 'about',
            },
          },
          {
            position: 4,
            content: {
              name: 'Contact Us',
              destinationType: 'internal',
              pageKey: 'contact',
            },
          },
        ],
      },
      {
        key: 'social-media',
        type: 'list',
        position: 3,
        content: {},
        items: [
          {
            position: 1,
            content: { platform: 'facebook', url: 'https://www.facebook.com/' },
          },
          {
            position: 2,
            content: { platform: 'instagram', url: 'https://www.instagram.com/' },
          },
          {
            position: 3,
            content: { platform: 'youtube', url: 'https://www.youtube.com/' },
          },
        ],
      },
    ],
  },
];

async function seedCmsDocument(
  prisma: PrismaClient,
  documentSeed: DocumentSeed,
): Promise<void> {
  const document = await prisma.cmsDocument.upsert({
    where: { key: documentSeed.key },
    create: {
      key: documentSeed.key,
      title: documentSeed.title,
      status: CmsDocumentStatus.PUBLISHED,
    },
    update: {
      title: documentSeed.title,
      status: CmsDocumentStatus.PUBLISHED,
    },
  });

  for (const sectionSeed of documentSeed.sections) {
    const section = await prisma.cmsSection.upsert({
      where: {
        documentId_key: {
          documentId: document.id,
          key: sectionSeed.key,
        },
      },
      create: {
        documentId: document.id,
        key: sectionSeed.key,
        type: sectionSeed.type,
        position: sectionSeed.position,
        isVisible: true,
        content: sectionSeed.content,
        imageUrl: sectionSeed.imageUrl ?? null,
        imagePublicId: sectionSeed.imagePublicId ?? null,
      },
      update: {
        type: sectionSeed.type,
        position: sectionSeed.position,
        isVisible: true,
        content: sectionSeed.content,
        imageUrl: sectionSeed.imageUrl ?? null,
        imagePublicId: sectionSeed.imagePublicId ?? null,
      },
    });

    for (const itemSeed of sectionSeed.items ?? []) {
      await prisma.cmsSectionItem.upsert({
        where: {
          sectionId_position: {
            sectionId: section.id,
            position: itemSeed.position,
          },
        },
        create: {
          sectionId: section.id,
          position: itemSeed.position,
          content: itemSeed.content,
        },
        update: {
          content: itemSeed.content,
        },
      });
    }
  }

  console.log(
    `Seeded CMS document "${documentSeed.key}" (${documentSeed.sections.length} sections).`,
  );
}

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required to run the CMS seed.');
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  try {
    console.log('Starting CMS-only seed...');
    for (const documentSeed of cmsDocuments) {
      await seedCmsDocument(prisma, documentSeed);
    }
    console.log('CMS-only seed completed.');
  } finally {
    await prisma.$disconnect();
  }
}

await main().catch((error: unknown) => {
  console.error('CMS seed failed:', error);
  process.exitCode = 1;
});
