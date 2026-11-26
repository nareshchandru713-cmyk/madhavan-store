/**
 * Demonstration reviews. They are stored with is_demo = 1 and always shown with a
 * "Demo review" label — they are sample content, not verified customer feedback.
 * Generation is deterministic (seeded by SKU) so re-running the seed is idempotent.
 */
import type { CatalogEntry } from "@/data/catalog";
import { rng } from "@/lib/art/core";

type Template = { rating: number; title: string; body: string };

const NAMES = [
  "Aarav K.", "Priyanka S.", "Rohit M.", "Ananya R.", "Vikas P.", "Sneha T.", "Arjun N.", "Kavya I.", "Rahul D.", "Meera J.",
  "Aditya G.", "Ishita B.", "Karthik V.", "Divya L.", "Siddharth C.", "Pooja A.", "Nikhil H.", "Lakshmi P.", "Farhan Q.", "Neha W.",
  "Varun Y.", "Sana F.", "Harish R.", "Deepa K.", "Manish O.", "Riya E.", "Gaurav S.", "Anjali U.", "Suresh B.", "Tanvi M.",
  "Abhishek J.", "Shreya N.", "Imran K.", "Nandini S.", "Prakash T.", "Aisha R.", "Kiran D.", "Swati G.", "Rajesh V.", "Fatima Z.",
  "Joseph M.", "Gurpreet S.", "Lalitha R.", "Mohit A.", "Bhavna C.", "Tenzin D.", "Arvind N.", "Zoya H.", "Vivek P.", "Revathi K.",
];

const POOLS: Record<string, Template[]> = {
  electronics: [
    { rating: 5, title: "Excellent value", body: "Using it daily for three weeks now. Build quality feels premium for the price and setup took less than five minutes." },
    { rating: 5, title: "Exceeded expectations", body: "Did not expect this level of quality at this price. Packaging was secure and everything worked straight out of the box." },
    { rating: 5, title: "Highly recommend", body: "Bought this after comparing several options. Performance is smooth, no issues so far, and the sale price made it an easy decision." },
    { rating: 5, title: "Solid purchase", body: "Delivered a day early and looks exactly like the pictures. The finish and fit are excellent." },
    { rating: 5, title: "Great for daily use", body: "I use it for work and entertainment every day. No complaints at all — would buy again." },
    { rating: 4, title: "Good, a few small niggles", body: "Overall very happy with it. The manual could be clearer, but performance is good for the money." },
    { rating: 4, title: "Worth it on discount", body: "Good product at the discounted price. Feels well made; I'd give five stars with a slightly better accessory bundle." },
    { rating: 4, title: "Does the job well", body: "Works as described. Took a little time to get used to the companion app, but no real issues." },
    { rating: 4, title: "Sturdy build", body: "Sturdy build and good performance. The outer delivery box was dented but the product inside was perfect." },
    { rating: 3, title: "Average", body: "It's okay for the price. Does what it says, but I expected slightly better finishing." },
    { rating: 3, title: "Mixed feelings", body: "Some features are great, others feel basic. Decent if you get it on sale." },
    { rating: 2, title: "Connectivity hiccup", body: "Had a connectivity issue in the first week. Support was responsive, but the experience could be smoother." },
    { rating: 1, title: "Received a faulty unit", body: "The unit I received had a defect and I had to request a replacement. Hopefully a one-off." },
  ],
  clothing: [
    { rating: 5, title: "Perfect fit", body: "Ordered my usual size and it fits perfectly. The fabric feels soft and the colour is exactly as shown." },
    { rating: 5, title: "Lovely quality", body: "Stitching is neat and the material feels premium. Washed it twice with no shrinking or fading." },
    { rating: 5, title: "Great buy", body: "Comfortable enough to wear all day. Got compliments the first time I wore it." },
    { rating: 5, title: "Value for money", body: "For this price the quality is excellent. Already ordered another colour." },
    { rating: 4, title: "Good, runs slightly large", body: "Nice fabric and finish. It runs a little large, so consider sizing down." },
    { rating: 4, title: "Nice, colour a shade different", body: "Quality is good. The colour is a shade lighter than the photos but still looks great." },
    { rating: 4, title: "Comfortable", body: "Comfortable and well stitched. Would love more colour options." },
    { rating: 3, title: "Okay quality", body: "Fabric is decent but thinner than I expected. Fine for the price." },
    { rating: 3, title: "Fit is average", body: "The fit was a bit off around the shoulders for me, so I exchanged it for another size." },
    { rating: 2, title: "Slight fading", body: "Looked great at first, but the colour faded a little after a few washes." },
    { rating: 1, title: "Wrong size received", body: "Received a different size from the one I ordered. The exchange was processed, but it was inconvenient." },
  ],
  groceries: [
    { rating: 5, title: "Fresh and good quality", body: "Packed well and well within its best-before date. Quality matches what we buy locally, at a better price." },
    { rating: 5, title: "Monthly staple", body: "We order this every month now. Taste and quality have been consistent every time." },
    { rating: 5, title: "Excellent", body: "Great aroma and taste. Delivered quickly and the packaging was intact." },
    { rating: 5, title: "Good value", body: "Better price than my neighbourhood store and the quality is just as good." },
    { rating: 4, title: "Good product", body: "Good quality overall. A resealable pack would make it even better." },
    { rating: 4, title: "Tasty", body: "Tastes good and fresh. A little expensive without the discount." },
    { rating: 4, title: "Reliable", body: "Good, consistent quality. Delivery could be a bit faster." },
    { rating: 3, title: "Average", body: "Quality is okay — nothing special compared to other brands." },
    { rating: 3, title: "Packaging could improve", body: "The product is fine, but the outer packaging was slightly damaged on arrival." },
    { rating: 2, title: "Not as fresh this time", body: "This batch didn't seem as fresh as my previous order. Will try once more." },
    { rating: 1, title: "Pack arrived torn", body: "The pack arrived torn and some of it had spilled. Got a refund, but disappointing." },
  ],
  household: [
    { rating: 5, title: "Works brilliantly", body: "Does exactly what it promises. Quality feels much better than the price suggests." },
    { rating: 5, title: "Very useful", body: "Using it every day at home. Sturdy, well finished and easy to clean." },
    { rating: 5, title: "Great quality", body: "Excellent build quality. Looks great at home and arrived in perfect condition." },
    { rating: 5, title: "Recommended", body: "Bought one and immediately ordered another for my parents." },
    { rating: 4, title: "Good value", body: "Good product for the price. A couple of small finishing marks, but nothing that affects use." },
    { rating: 4, title: "Happy with it", body: "Works well. The instructions could be clearer." },
    { rating: 4, title: "Nice", body: "Nice quality and a good size. Would buy again on sale." },
    { rating: 3, title: "Okay", body: "It's alright. Does the job, but I expected a little more for the price." },
    { rating: 3, title: "Average durability", body: "Decent, but I'm not sure how long it will last with daily use." },
    { rating: 2, title: "Smaller than expected", body: "Smaller than it looked in the photos. Check the dimensions before buying." },
    { rating: 1, title: "Damaged in transit", body: "Arrived damaged. The replacement was fine, but the first delivery was a letdown." },
  ],
};

/** Hand-written reviews for featured products. */
const SPECIFIC: Record<string, Template[]> = {
  "EL-SPH-001": [
    { rating: 5, title: "Camera is the highlight", body: "The 50MP main camera takes sharp, natural-looking photos even indoors and the OIS really helps at night. 67W charging takes me from 15% to about 60% in 20 minutes." },
    { rating: 4, title: "Great display, average speakers", body: "The AMOLED screen is bright and smooth at 120Hz and the battery easily lasts a day of heavy use. Speakers could be a little louder." },
    { rating: 5, title: "Excellent value 5G phone", body: "Upgraded from a three-year-old phone and the difference is huge. Smooth, no heating after an hour of gaming, and 5G works well in my area." },
  ],
  "EL-LAP-001": [
    { rating: 5, title: "Perfect work laptop", body: "Light enough to carry every day and the battery gets me through a full workday. The 2.2K screen is sharp and great for spreadsheets." },
    { rating: 4, title: "Fast and quiet", body: "Boots in seconds and stays quiet under normal use. One more USB-A port would be nice, but the USB-C ports cover most needs." },
  ],
  "EL-HPH-001": [
    { rating: 5, title: "ANC is genuinely impressive", body: "Metro announcements and office chatter almost disappear. Comfortable for 3–4 hour sessions and the battery lasts more than a week of commuting." },
    { rating: 4, title: "Great sound, snug at first", body: "Rich bass and clear vocals. They feel a bit tight for the first few days but loosen up. Multipoint with my laptop and phone works flawlessly." },
    { rating: 3, title: "Good, but heavy for long use", body: "Sound and ANC are good for the price, but after a couple of hours they start to feel heavy." },
  ],
  "EL-SWT-001": [
    { rating: 5, title: "Bright screen, calling works well", body: "The AMOLED display is readable in sunlight and calls through the watch are clear. Battery lasts around six days for me." },
    { rating: 4, title: "Good fitness tracker", body: "Step and heart-rate tracking closely match my old band and the app is simple. Sleep tracking is occasionally a little off." },
  ],
  "EL-HOM-001": [
    { rating: 5, title: "Great picture for the price", body: "4K content looks vivid and HDR scenes are impressive for a 43-inch TV. Installation was arranged the next day." },
    { rating: 4, title: "Good TV, remote could be better", body: "Picture and sound are good and the apps run smoothly. The voice remote sometimes needs a second try." },
  ],
  "CL-MSH-001": [
    { rating: 5, title: "Crisp and comfortable", body: "The Oxford fabric feels premium and breathes well in Bengaluru weather. The slim fit is spot on in my usual size M." },
    { rating: 4, title: "Size up if you're broad", body: "Good fabric and stitching. If you have broad shoulders, go one size up as the slim fit is snug." },
  ],
  "CL-WTP-002": [
    { rating: 5, title: "Beautiful print", body: "The indigo print is even prettier in person and the cotton is soft. Wore it to the office and got several compliments." },
    { rating: 5, title: "Comfortable everyday kurti", body: "Breathable, well stitched and the length is perfect. The colour didn't bleed after the first cold wash." },
  ],
  "CL-JNS-001": [
    { rating: 5, title: "Best-fitting jeans I own", body: "The stretch makes them comfortable for long days and they hold their shape. The dark wash looks smart with a shirt." },
    { rating: 4, title: "Good quality denim", body: "Nice thick denim with a little stretch. The length was a bit long for me, but easily altered." },
  ],
  "CL-HOD-001": [
    { rating: 5, title: "Warm and super soft", body: "Thick fleece that's very warm for Delhi winters. The hood keeps its shape and it hasn't pilled after several washes." },
    { rating: 4, title: "Great hoodie, roomy fit", body: "Quality is excellent. It's a relaxed fit, so size down if you prefer a closer fit." },
  ],
  "CL-SHO-001": [
    { rating: 5, title: "Light and cushioned", body: "Running 5 km every morning in these for a month. Very light, well cushioned and the knit upper keeps my feet cool." },
    { rating: 4, title: "Comfortable and true to size", body: "True to size and comfortable from day one. Grip is good on both the treadmill and the road." },
  ],
  "GR-RIC-001": [
    { rating: 5, title: "Long grains, lovely aroma", body: "The grains elongate nicely and stay separate — made a perfect biryani. The aroma fills the kitchen while it cooks." },
    { rating: 5, title: "Consistent quality", body: "Third time ordering. Quality has been consistent and it's cheaper than our local store." },
  ],
  "GR-WHF-001": [
    { rating: 5, title: "Soft rotis every time", body: "Rotis stay soft even a few hours later. Tastes fresh and you can tell it's whole wheat." },
    { rating: 4, title: "Good atta", body: "Good quality and well packed. The 10 kg pack is better value for a family of four." },
  ],
  "GR-PUL-001": [
    { rating: 5, title: "Cooks quickly", body: "Unpolished and clean — hardly any stones. Cooks in three whistles and the sambar turned out creamy." },
  ],
  "GR-BEV-001": [
    { rating: 5, title: "Strong chai", body: "Strong and malty with a lovely colour when you add milk. Exactly what we want for morning chai." },
    { rating: 4, title: "Good everyday tea", body: "Good strength and flavour. I'd love a 1 kg pack option." },
  ],
  "HH-CLN-001": [
    { rating: 5, title: "Pleasant fragrance", body: "Floors smell fresh for hours and one capful is enough for a whole room. The lavender isn't overpowering." },
  ],
  "HH-DET-001": [
    { rating: 5, title: "Works great in a front loader", body: "Low foam, no residue on clothes and stains came off in a cold wash. The 2 L pack lasts us over a month." },
    { rating: 4, title: "Effective detergent", body: "Cleans well and the fragrance is mild. The measuring cap makes dosing easy." },
  ],
  "HH-KIT-001": [
    { rating: 5, title: "Truly non-stick", body: "Dosas, sabzi, even paneer — nothing sticks and it cleans with just a sponge. Works perfectly on my induction cooktop." },
    { rating: 4, title: "Good kadai", body: "Heats evenly and the glass lid is handy. The handles get a little warm, so keep a cloth nearby." },
  ],
  "HH-DEC-001": [
    { rating: 5, title: "Gorgeous colours", body: "The handwoven texture and colours are lovely. They brightened up our living room instantly." },
  ],
  "HH-LGT-001": [
    { rating: 5, title: "Bright and efficient", body: "Very bright for 9W and no flicker at all. Replaced every bulb in our living room." },
  ],
};

export type DemoReview = {
  seedKey: string;
  sku: string;
  displayName: string;
  rating: number;
  title: string;
  body: string;
  daysAgo: number;
};

/** Ratings whose average is as close as possible to `target`. */
export function ratingsFor(target: number, count: number, random: () => number, fixed: number[] = []): number[] {
  const ratings = [...fixed];
  while (ratings.length < count) {
    const x = random();
    const v =
      target >= 4.4
        ? x < 0.62 ? 5 : x < 0.9 ? 4 : x < 0.97 ? 3 : 2
        : target >= 4.1
          ? x < 0.45 ? 5 : x < 0.82 ? 4 : x < 0.94 ? 3 : x < 0.98 ? 2 : 1
          : x < 0.32 ? 5 : x < 0.7 ? 4 : x < 0.88 ? 3 : x < 0.96 ? 2 : 1;
    ratings.push(v);
  }
  let sum = ratings.reduce((a, b) => a + b, 0);
  const want = Math.round(target * count);
  for (let guard = 0; sum !== want && guard < 500; guard++) {
    const i = fixed.length + Math.floor(random() * Math.max(1, count - fixed.length));
    if (i >= count) continue;
    if (sum < want && ratings[i] < 5) {
      ratings[i]++;
      sum++;
    } else if (sum > want && ratings[i] > 1) {
      ratings[i]--;
      sum--;
    }
  }
  return ratings;
}

export function demoReviewsFor(p: CatalogEntry): DemoReview[] {
  const random = rng(`reviews:${p.sku}`);
  const specific = SPECIFIC[p.sku] ?? [];
  const count = Math.max(p.reviews, specific.length);
  const ratings = ratingsFor(p.rating, count, random, specific.map((t) => t.rating));
  const pool = POOLS[p.category] ?? POOLS.household;
  const used = new Set<number>();
  const nameOffset = Math.floor(random() * NAMES.length);

  return ratings.map((rating, i) => {
    let template: Template;
    if (i < specific.length) {
      template = specific[i];
    } else {
      const candidates = pool.map((t, idx) => ({ t, idx })).filter(({ t, idx }) => t.rating === rating && !used.has(idx));
      const fallback = pool.map((t, idx) => ({ t, idx })).filter(({ t }) => t.rating === rating);
      const pick = (candidates.length ? candidates : fallback)[Math.floor(random() * (candidates.length || fallback.length))];
      used.add(pick.idx);
      template = pick.t;
    }
    return {
      seedKey: `demo-review:${p.sku}:${i + 1}`,
      sku: p.sku,
      displayName: NAMES[(nameOffset + i * 7) % NAMES.length],
      rating,
      title: template.title,
      body: template.body,
      daysAgo: Math.round(3 + random() * 170),
    };
  });
}
