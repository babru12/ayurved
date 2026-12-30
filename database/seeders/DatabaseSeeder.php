<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@ayurveda.local'],
            [
                'name' => 'Store Admin',
                'password' => 'password',
                'role' => 'admin',
                'email_verified_at' => now(),
            ]
        );

        User::updateOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Test User',
                'password' => 'password',
                'role' => 'customer',
                'email_verified_at' => now(),
            ]
        );

        $categories = [
            [
                'name' => 'Hair Care',
                'description' => 'Cold-infused herbal oils and sulphate-free shampoos for strong, thick hair.',
                'image' => '/storage/products/onion-hair-oil-main.webp',
                'sort_order' => 1,
            ],
            [
                'name' => 'Skin Care',
                'description' => 'Natural turmeric, sandalwood, and multani mitti formulations for glowing skin.',
                'image' => '/storage/products/haldi-chandan-soap-main.webp',
                'sort_order' => 2,
            ],
            [
                'name' => 'Herbal Wellness',
                'description' => 'Ayurvedic proprietary powders and granules for digestion and daily balance.',
                'image' => '/storage/products/amla-zing-blast-main.webp',
                'sort_order' => 3,
            ],
            [
                'name' => 'Oral Care',
                'description' => 'Herbal dental care enriched with neem, clove, pomegranate, and babool.',
                'image' => '/storage/products/vital-9x-shine-main.webp',
                'sort_order' => 4,
            ],
        ];

        $categorySlugs = [];
        $categoryMap = [];
        foreach ($categories as $data) {
            $slug = Str::slug($data['name']);
            $categorySlugs[] = $slug;
            $category = Category::updateOrCreate(
                ['slug' => $slug],
                [...$data, 'is_active' => true]
            );
            $categoryMap[$data['name']] = $category->id;
        }

        // Remove old demo categories
        Category::whereNotIn('slug', $categorySlugs)->delete();

        $products = [
            [
                'category' => 'Herbal Wellness',
                'name' => 'Amla Zing Blast Digestion Powder',
                'slug' => 'amla-zing-blast',
                'subtitle' => "Nature's care for digestion, bloating & constipation",
                'description' => 'Amla Zing Blast is a traditional Ayurvedic digestion powder formulated with Triphala, Amla, Haldi, Adrak, and Ajwain to support healthy digestion and relieve bloating.',
                'ingredients' => 'Kadi Patta (25g), Haldi (10g), Adrak (25g), Amla (25g), Harad (25g), Baheda (25g), Senna (25g), Kalimirch (10g), Ajwain (10g), Sendha Namak (10g)',
                'benefits' => 'Aids digestion, relieves bloating, fights constipation, 100% natural & herbal',
                'how_to_use' => 'Take 1–2 tablespoons at night after meal with lukewarm water, or as directed by a physician.',
                'storage_instructions' => 'Keep in a cool, dry & dark place. Do not use a wet spoon. Close the container tightly after use.',
                'sku' => 'TC45-AZB-200',
                'net_quantity' => 200,
                'unit' => 'g',
                'weight_grams' => 245,
                'price' => 299,
                'compare_at_price' => 349,
                'stock' => 45,
                'low_stock_threshold' => 10,
                'manufactured_at' => '2026-11-01',
                'expires_at' => '2028-10-31',
                'shelf_life' => '24 months',
                'batch_number' => 'TC45-2611A',
                'mfg_license_no' => '1283-ISM(HR)',
                'dosha_type' => 'Tridoshic',
                'origin' => 'Khordha, Odisha, India',
                'tag' => 'BESTSELLER',
                'is_featured' => true,
                'is_organic' => true,
                'is_vegan' => true,
                'is_cruelty_free' => true,
                'is_gmp_certified' => true,
                'gallery' => [
                    '/storage/products/amla-zing-blast-main.webp',
                    '/storage/products/amla-zing-blast-detail.webp',
                ],
            ],
            [
                'category' => 'Herbal Wellness',
                'name' => 'Diabetic Jadibuti Granules',
                'slug' => 'diabetic-jadibuti',
                'subtitle' => 'Supports healthy blood sugar levels & natural immunity',
                'description' => 'An Ayurvedic proprietary medicine crafted with Jamun, Karela, Gudmar, Giloy, Vijaysar, and Methi to help maintain balanced blood sugar and insulin sensitivity.',
                'ingredients' => 'Jamun (1g), Bel Patra (0.6g), Amla (0.6g), Methi (0.6g), Karela (1g), Kutki (0.5g), Giloy (0.5g), Vijaysar (0.5g), Tulsi (0.5g), Gudmar (1g), Neem (1g), Chirayta (0.5g), Paneer (0.5g), Dashmol (0.5g), Haldi (0.5g)',
                'benefits' => 'Helps control blood sugar, improves insulin sensitivity, boosts immunity naturally',
                'how_to_use' => 'Take 5g (1 tsp) twice daily with lukewarm water, or as directed by the physician.',
                'storage_instructions' => 'Keep in a cool, dry & dark place. Protect from direct sunlight and moisture.',
                'sku' => 'TC45-DJB-200',
                'net_quantity' => 200,
                'unit' => 'g',
                'weight_grams' => 250,
                'price' => 449,
                'compare_at_price' => 549,
                'stock' => 30,
                'low_stock_threshold' => 10,
                'manufactured_at' => '2026-11-01',
                'expires_at' => '2028-10-31',
                'shelf_life' => '24 months',
                'batch_number' => 'TC45-2611D',
                'mfg_license_no' => '1283-ISM(HR)',
                'dosha_type' => 'Pitta-Kapha',
                'origin' => 'Khordha, Odisha, India',
                'tag' => 'AYURVEDIC',
                'is_featured' => true,
                'is_organic' => true,
                'is_vegan' => true,
                'is_cruelty_free' => true,
                'is_gmp_certified' => true,
                'gallery' => [
                    '/storage/products/diabetic-jadibuti-main.webp',
                    '/storage/products/diabetic-jadibuti-detail.webp',
                ],
            ],
            [
                'category' => 'Hair Care',
                'name' => 'Onion Hair Oil',
                'slug' => 'onion-hair-oil',
                'subtitle' => 'With red onion & 10 powerful herbs for strong, thick hair',
                'description' => 'Miracle herbal hair oil enriched with red onion extract and 10 traditional herbs. Free from parabens, mineral oil, silicones, and sulphates.',
                'ingredients' => 'Red Onion Extract, Kalonji Seed Oil, Bhringraj, Amla, Brahmi, Hibiscus, Sesame Oil, Fenugreek',
                'benefits' => 'Strengthens hair roots, reduces hair fall, promotes hair growth, nourishes & improves texture',
                'how_to_use' => 'Massage gently into scalp and hair lengths. Leave for 1–2 hours or overnight before washing.',
                'storage_instructions' => 'Store in a cool, dry place away from direct sunlight.',
                'sku' => 'TC45-OHO-200',
                'net_quantity' => 200,
                'unit' => 'ml',
                'weight_grams' => 240,
                'price' => 349,
                'compare_at_price' => 449,
                'stock' => 40,
                'low_stock_threshold' => 10,
                'manufactured_at' => '2026-11-10',
                'expires_at' => '2028-11-09',
                'shelf_life' => '24 months',
                'batch_number' => 'TC45-2611O',
                'mfg_license_no' => '1283-ISM(HR)',
                'dosha_type' => 'Tridoshic',
                'origin' => 'India',
                'tag' => 'BESTSELLER',
                'is_featured' => true,
                'is_organic' => true,
                'is_vegan' => true,
                'is_cruelty_free' => true,
                'is_gmp_certified' => true,
                'gallery' => [
                    '/storage/products/onion-hair-oil-main.webp',
                    '/storage/products/onion-hair-oil-detail.webp',
                ],
            ],
            [
                'category' => 'Hair Care',
                'name' => 'Herbal Shampoo',
                'slug' => 'herbal-shampoo',
                'subtitle' => 'Enriched with 21 powerful herbs · Paraben & sulphate free',
                'description' => 'Gentle daily herbal cleanser enriched with 21 botanicals including Amla, Hibiscus, and Aloe Vera for stronger, thicker, and naturally shiny hair.',
                'ingredients' => 'Amla, Hibiscus, Aloe Vera, Shikakai, Reetha, Bhringraj, Neem, Brahmi (21 Herbal Extracts)',
                'benefits' => 'Promotes hair growth, strengthens hair roots, reduces hair fall, adds natural shine & softness',
                'how_to_use' => 'Apply to wet hair, massage gently into the scalp for 2–3 minutes, and rinse thoroughly.',
                'storage_instructions' => 'Store at room temperature away from direct heat.',
                'sku' => 'TC45-HS-200',
                'net_quantity' => 200,
                'unit' => 'ml',
                'weight_grams' => 240,
                'price' => 299,
                'compare_at_price' => 379,
                'stock' => 38,
                'low_stock_threshold' => 10,
                'manufactured_at' => '2026-11-10',
                'expires_at' => '2028-11-09',
                'shelf_life' => '24 months',
                'batch_number' => 'TC45-2611S',
                'mfg_license_no' => '1283-ISM(HR)',
                'dosha_type' => 'Tridoshic',
                'origin' => 'India',
                'tag' => 'POPULAR',
                'is_featured' => true,
                'is_organic' => true,
                'is_vegan' => true,
                'is_cruelty_free' => true,
                'is_gmp_certified' => true,
                'gallery' => [
                    '/storage/products/herbal-shampoo-main.webp',
                    '/storage/products/herbal-shampoo-detail.webp',
                ],
            ],
            [
                'category' => 'Skin Care',
                'name' => 'Haldi Chandan Soap',
                'slug' => 'haldi-chandan-soap',
                'subtitle' => 'Enriched with turmeric & sandalwood for glowing skin',
                'description' => '100% natural bathing bar crafted with pure turmeric and sandalwood to gently cleanse, brighten, and nourish all skin types.',
                'ingredients' => 'Turmeric (Haldi) Extract, Sandalwood (Chandan) Powder, Botanical Glycerin Base',
                'benefits' => 'Skin brightening, deep cleansing, natural glow, suitable for all skin types',
                'how_to_use' => 'Lather gently on wet skin, massage for 30 seconds, and rinse thoroughly with water.',
                'storage_instructions' => 'Keep in a well-drained soap dish between uses.',
                'sku' => 'TC45-HCS-100',
                'net_quantity' => 100,
                'unit' => 'g',
                'weight_grams' => 115,
                'price' => 149,
                'compare_at_price' => 199,
                'stock' => 60,
                'low_stock_threshold' => 12,
                'manufactured_at' => '2026-11-15',
                'expires_at' => '2028-11-14',
                'shelf_life' => '24 months',
                'batch_number' => 'TC45-2611H',
                'mfg_license_no' => '1283-ISM(HR)',
                'dosha_type' => 'Tridoshic',
                'origin' => 'India',
                'tag' => 'NATURAL',
                'is_featured' => true,
                'is_organic' => true,
                'is_vegan' => true,
                'is_cruelty_free' => true,
                'is_gmp_certified' => false,
                'gallery' => [
                    '/storage/products/haldi-chandan-soap-main.webp',
                    '/storage/products/haldi-chandan-soap-detail.webp',
                ],
            ],
            [
                'category' => 'Skin Care',
                'name' => 'Multani Mitti Scrub',
                'slug' => 'multani-mitti-scrub',
                'subtitle' => 'Natural & deep cleansing with Aloe Vera & Neem',
                'description' => 'Paraben-free botanical facial scrub combining mineral-rich Multani Mitti, soothing Aloe Vera, and purifying Neem for clear, radiant skin.',
                'ingredients' => 'Multani Mitti (Fuller’s Earth), Aloe Vera Extract, Neem Leaf Extract',
                'benefits' => 'Deep cleansing, removes dead skin, controls excess oil, restores natural glow',
                'how_to_use' => 'Apply evenly on damp face, massage gently in circular motions, leave for 5 minutes, and rinse.',
                'storage_instructions' => 'Close lid tightly after use. Store in a cool, dry place.',
                'sku' => 'TC45-MMS-100',
                'net_quantity' => 100,
                'unit' => 'g',
                'weight_grams' => 135,
                'price' => 249,
                'compare_at_price' => 299,
                'stock' => 32,
                'low_stock_threshold' => 10,
                'manufactured_at' => '2026-11-15',
                'expires_at' => '2028-11-14',
                'shelf_life' => '24 months',
                'batch_number' => 'TC45-2611M',
                'mfg_license_no' => '1283-ISM(HR)',
                'dosha_type' => 'Pitta-Kapha',
                'origin' => 'India',
                'tag' => 'NEW',
                'is_featured' => false,
                'is_organic' => true,
                'is_vegan' => true,
                'is_cruelty_free' => true,
                'is_gmp_certified' => false,
                'gallery' => [
                    '/storage/products/multani-mitti-scrub-main.webp',
                    '/storage/products/multani-mitti-scrub-detail.webp',
                ],
            ],
            [
                'category' => 'Oral Care',
                'name' => 'Vital 9X Shine Herbal Toothpaste',
                'slug' => 'vital-9x-shine',
                'subtitle' => 'Enamel & gum protection with Neem, Clove & Pomegranate',
                'description' => 'Anti-microbial herbal toothpaste enriched with Neem, Pomegranate, Clove, Amla, Akarkara, and Babool bark for strong teeth, healthy gums, and fresh breath.',
                'ingredients' => 'Neem, Pomegranate, Clove (Long), Amla, Akarkara, Babool Bark, Lemon',
                'benefits' => 'Enamel protection, strengthens gums, fights bad breath & plaque, anti-bacterial',
                'how_to_use' => 'Brush thoroughly twice daily. For external oral use only; do not swallow.',
                'storage_instructions' => 'Replace cap tightly after every use. Store in a cool, dry & dark place.',
                'sku' => 'TC45-V9X-100',
                'net_quantity' => 100,
                'unit' => 'g',
                'weight_grams' => 120,
                'price' => 129,
                'compare_at_price' => 159,
                'stock' => 55,
                'low_stock_threshold' => 10,
                'manufactured_at' => '2026-11-20',
                'expires_at' => '2028-11-19',
                'shelf_life' => '24 months',
                'batch_number' => 'TC45-2611V',
                'mfg_license_no' => '1283-ISM(HR)',
                'dosha_type' => 'Tridoshic',
                'origin' => 'India',
                'tag' => 'HERBAL CARE',
                'is_featured' => false,
                'is_organic' => true,
                'is_vegan' => true,
                'is_cruelty_free' => true,
                'is_gmp_certified' => true,
                'gallery' => [
                    '/storage/products/vital-9x-shine-main.webp',
                    '/storage/products/vital-9x-shine-detail.webp',
                ],
            ],
        ];

        $productSlugs = [];
        foreach ($products as $item) {
            $categoryId = $categoryMap[$item['category']] ?? null;
            $gallery = $item['gallery'];
            unset($item['category'], $item['gallery']);

            $productSlugs[] = $item['slug'];

            $product = Product::updateOrCreate(
                ['slug' => $item['slug']],
                [
                    ...$item,
                    'category_id' => $categoryId,
                    'image' => $gallery[0],
                    'is_active' => true,
                ]
            );

            $product->images()->delete();
            foreach ($gallery as $index => $path) {
                $product->images()->create([
                    'path' => $path,
                    'is_primary' => $index === 0,
                    'sort_order' => $index,
                ]);
            }
        }

        // Remove old demo products
        Product::whereNotIn('slug', $productSlugs)->delete();

        $this->call(DeliveryPartnerSeeder::class);
    }
}
