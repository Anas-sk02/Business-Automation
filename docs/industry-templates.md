# SignalForge AI — Industry Templates

## Overview

Each industry template provides context that adapts the entire pipeline: search queries, website audit checks, AI analysis, opportunity detection, and WhatsApp messaging.

---

## Template Structure

Each template contains:
```json
{
  "id": "coaching_institutes",
  "label": "Coaching / Tuition / Education Centers",
  "icon": "🏫",
  "search_variations": ["coaching institutes", "tuition classes", ...],
  "website_checks": { ... },
  "common_opportunities": ["...", "..."],
  "pain_points": ["...", "..."],
  "pitch_angles": { ... },
  "ai_context": "..."
}
```

---

## 1. Coaching / Tuition / Education Centers

```json
{
  "id": "coaching_institutes",
  "label": "Coaching / Tuition / Education Centers",
  "icon": "🏫",
  "search_variations": [
    "coaching institutes in {location}",
    "tuition classes in {location}",
    "coaching classes {location}",
    "IIT coaching {location}",
    "NEET coaching {location}",
    "academic coaching {location}",
    "home tuition {location}",
    "study center {location}"
  ],
  "website_checks": {
    "has_course_listing": "Check for pages listing courses or subjects offered",
    "has_admission_form": "Check for online admission or registration form",
    "has_fee_structure": "Check for fee information or inquiry form for fees",
    "has_results_section": "Check for results, testimonials, or student achievements",
    "has_faculty_info": "Check for teacher/faculty profiles",
    "has_batch_timing": "Check for class schedule or batch timings"
  },
  "common_opportunities": [
    "No online inquiry form for students/parents",
    "No course listing page",
    "No online admission process",
    "Mobile website not usable for parents browsing on phone",
    "No batch timing or schedule information online",
    "No student results or testimonials to build trust",
    "Missing WhatsApp inquiry link"
  ],
  "pain_points": [
    "Parents search for coaching on phone, need mobile-friendly experience",
    "Competition is high, online presence matters for trust",
    "Students compare coaching institutes online before visiting",
    "Manual admission process is slow and error-prone",
    "No way for parents to inquire online after hours"
  ],
  "pitch_angles": {
    "website_development": "Help students and parents find your coaching online with a professional website that showcases courses, results, and easy inquiry",
    "website_redesign": "Improve your website so parents can easily browse courses, check timings, and submit inquiries from their phone",
    "digital_marketing": "Help more students discover your coaching through Google search and social media"
  },
  "ai_context": "This is a coaching institute or tuition center. Key visitors are parents of school students looking for academic coaching. They typically search on mobile, check Google ratings, compare institutes, and want to see courses, fee structure, and results before visiting. An inquiry form or WhatsApp link is crucial for capturing leads after hours."
}
```

## 2. Clinics / Hospitals / Doctors

```json
{
  "id": "clinics",
  "label": "Clinics / Hospitals / Doctors",
  "icon": "🏥",
  "search_variations": [
    "clinics in {location}",
    "doctors in {location}",
    "hospitals in {location}",
    "dental clinics {location}",
    "eye clinics {location}",
    "skin clinics {location}",
    "healthcare centers {location}",
    "medical clinics {location}"
  ],
  "website_checks": {
    "has_appointment_booking": "Check for online appointment form or booking system",
    "has_doctor_profiles": "Check for doctor profiles with qualifications",
    "has_timings": "Check for clinic timings and availability",
    "has_services_list": "Check for list of medical services or specializations",
    "has_location_map": "Check for embedded Google Maps or directions",
    "has_emergency_info": "Check for emergency contact or 24/7 availability info"
  },
  "common_opportunities": [
    "No online appointment booking (patients must call)",
    "No doctor profiles with qualifications on website",
    "Clinic timings not visible on website",
    "No services or specialization listing",
    "Mobile site not usable for patients searching on phone",
    "No Google Maps or directions on contact page",
    "No patient testimonials or reviews showcased"
  ],
  "pain_points": [
    "Patients search for doctors on mobile and expect to book online",
    "Phone-only appointments lead to missed bookings after hours",
    "Patients compare doctors by online presence and reviews",
    "No online presence means losing patients to Practo-listed competitors",
    "Patients want to see doctor qualifications before visiting"
  ],
  "pitch_angles": {
    "website_development": "Help patients find and book appointments with your clinic online, showcasing your doctors and services professionally",
    "website_redesign": "Make it easy for patients to book appointments, find your location, and trust your clinic through a modern website",
    "digital_marketing": "Appear in Google when patients search for doctors in your area"
  },
  "ai_context": "This is a medical clinic or doctor's practice. Patients search on mobile, compare clinics, check doctor qualifications, and want to book appointments online. Key website features: appointment booking, doctor profiles, services list, timings, and location map. Online booking is a major differentiator."
}
```

## 3. Restaurants / Cafes / Cloud Kitchens

```json
{
  "id": "restaurants",
  "label": "Restaurants / Cafes / Cloud Kitchens",
  "icon": "🍕",
  "search_variations": [
    "restaurants in {location}",
    "cafes in {location}",
    "best restaurants {location}",
    "food delivery {location}",
    "biryani {location}",
    "vegetarian restaurants {location}",
    "fine dining {location}",
    "cloud kitchen {location}"
  ],
  "website_checks": {
    "has_menu": "Check for online menu with items and prices",
    "has_reservation": "Check for table booking or reservation system",
    "has_delivery_links": "Check for Zomato, Swiggy, or direct ordering links",
    "has_food_photos": "Check for food photography or gallery",
    "has_location_hours": "Check for address, map, and opening hours",
    "has_special_offers": "Check for offers, combos, or event catering info"
  },
  "common_opportunities": [
    "No online menu (customers can't see what's available)",
    "No food photos (visual appeal drives restaurant choice)",
    "No table reservation option",
    "No direct ordering or delivery link",
    "Mobile site not usable for customers checking menu on phone",
    "No link to Zomato/Swiggy listings",
    "No WhatsApp ordering option"
  ],
  "pitch_angles": {
    "website_development": "Showcase your menu with beautiful food photos and let customers order or book tables directly through your website",
    "website_redesign": "Make your restaurant stand out online with a stunning menu, gallery, and easy reservation system"
  },
  "ai_context": "This is a restaurant or cafe. Customers search on mobile, check menus, look at food photos, read reviews, and want to book tables or order food online. Visual appeal is crucial. Key features: online menu with photos, reservation system, delivery links, and location with hours."
}
```

## 4. Gyms / Fitness Centers / Yoga Studios

```json
{
  "id": "gyms",
  "label": "Gyms / Fitness Centers / Yoga Studios",
  "icon": "🏋️",
  "search_variations": [
    "gyms in {location}",
    "fitness centers {location}",
    "yoga classes {location}",
    "personal trainers {location}",
    "crossfit {location}",
    "gym near me {location}",
    "health club {location}",
    "martial arts {location}"
  ],
  "website_checks": {
    "has_membership_plans": "Check for membership/pricing plans",
    "has_class_schedule": "Check for class schedule or timetable",
    "has_trial_offer": "Check for free trial or demo class offer",
    "has_trainer_profiles": "Check for trainer/instructor profiles",
    "has_facility_photos": "Check for gym/facility photos or virtual tour",
    "has_contact_form": "Check for inquiry or join-now form"
  },
  "common_opportunities": [
    "No membership plans or pricing on website",
    "No class schedule visible online",
    "No free trial or demo class offer",
    "No trainer profiles or certifications shown",
    "No facility photos showing equipment and space",
    "Mobile site not optimized for people searching on phone",
    "No WhatsApp inquiry link for quick questions"
  ],
  "pitch_angles": {
    "website_development": "Attract more members by showcasing your facilities, trainers, and membership plans with an easy sign-up process online",
    "website_redesign": "Help potential members see your gym's value with professional facility photos, schedules, and easy trial booking"
  },
  "ai_context": "This is a gym or fitness center. Potential members search on mobile, compare gyms by facilities and pricing, want to see the space, and look for trial offers. Key features: membership plans, class schedule, trainer profiles, facility photos, and trial booking."
}
```

## 5. Electronics / Mobile Stores

```json
{
  "id": "electronics",
  "label": "Electronics / Mobile Stores",
  "icon": "📱",
  "search_variations": [
    "electronics shops in {location}",
    "mobile stores {location}",
    "computer shops {location}",
    "laptop stores {location}",
    "mobile repair {location}",
    "electronics dealers {location}",
    "mobile accessories {location}",
    "gadget shops {location}"
  ],
  "website_checks": {
    "has_product_catalog": "Check for product listings or catalog",
    "has_price_info": "Check for price ranges or product categories with prices",
    "has_brands_listed": "Check for brand partnerships or authorized dealer info",
    "has_service_section": "Check for repair/service section",
    "has_emi_info": "Check for EMI or financing options",
    "has_whatsapp_order": "Check for WhatsApp ordering or inquiry link"
  },
  "common_opportunities": [
    "No product catalog (customers can't browse before visiting)",
    "No price information (customers compare online first)",
    "No service/repair section information",
    "No EMI or financing option details",
    "Customers going to Amazon/Flipkart instead because they can't see your inventory",
    "No WhatsApp order or inquiry option",
    "Mobile site not usable for people comparing products on phone"
  ],
  "pitch_angles": {
    "website_development": "Let customers browse your products online before visiting. Show your inventory, prices, and special offers to compete with online marketplaces",
    "website_redesign": "Bring your offline store online — let customers see what you have, compare prices, and reach you easily"
  },
  "ai_context": "This is an electronics or mobile store. Customers search online and compare prices before visiting physical stores. Without an online product catalog, they go directly to Amazon/Flipkart. Key features: product catalog with photos and prices, brand information, service/repair section, EMI options, and easy contact method."
}
```

## 6. Clothing / Fashion Boutiques

```json
{
  "id": "clothing",
  "label": "Clothing / Fashion Boutiques",
  "icon": "👔",
  "search_variations": [
    "clothing stores in {location}",
    "fashion boutiques {location}",
    "dress shops {location}",
    "saree shops {location}",
    "men's wear {location}",
    "women's fashion {location}",
    "designer boutiques {location}",
    "ethnic wear {location}"
  ],
  "website_checks": {
    "has_product_gallery": "Check for product photos or collections gallery",
    "has_collections": "Check for categorized collections (ethnic, casual, etc.)",
    "has_size_guide": "Check for size guide or measurement information",
    "has_online_ordering": "Check for online ordering or WhatsApp ordering",
    "has_new_arrivals": "Check for new arrivals or seasonal collection section",
    "has_store_info": "Check for store location, hours, and trial room availability"
  },
  "common_opportunities": [
    "No product gallery (customers want to see collection before visiting)",
    "No organized collections by category",
    "No WhatsApp catalog or ordering option",
    "No new arrivals or trending section",
    "Mobile site not optimized for browsing fashion photos",
    "No online presence means losing to competitors with Instagram shops",
    "No size guide for online inquiries"
  ],
  "pitch_angles": {
    "website_development": "Showcase your collection with beautiful photos, make it easy for customers to browse and inquire, and compete with online fashion brands",
    "website_redesign": "Bring your fashion store online with a stunning gallery, easy WhatsApp ordering, and social media integration"
  },
  "ai_context": "This is a clothing or fashion store. Customers, especially younger demographics, browse fashion online before visiting. Instagram and WhatsApp are key sales channels. Without an online gallery, they lose customers to online competitors. Key features: product gallery, categorized collections, WhatsApp ordering, and new arrivals."
}
```

## 7. Real Estate / Property Dealers

```json
{
  "id": "real_estate",
  "label": "Real Estate / Property Dealers",
  "icon": "🏠",
  "search_variations": [
    "real estate agents in {location}",
    "property dealers {location}",
    "flats for sale {location}",
    "property consultants {location}",
    "real estate brokers {location}",
    "commercial property {location}",
    "rental properties {location}",
    "builders {location}"
  ],
  "website_checks": {
    "has_property_listings": "Check for property listings with details",
    "has_property_search": "Check for search/filter functionality for properties",
    "has_property_photos": "Check for property photos or virtual tours",
    "has_price_range": "Check for price information or budget filters",
    "has_agent_profiles": "Check for agent/team profiles",
    "has_inquiry_form": "Check for property inquiry or callback form"
  },
  "common_opportunities": [
    "No property listings on website (all on 99acres/MagicBricks only)",
    "No property search or filter functionality",
    "No property photos or virtual tours",
    "No inquiry form for interested buyers",
    "Mobile site not optimized for property browsing",
    "No agent profiles to build trust",
    "Competing agents have better online presence"
  ],
  "pitch_angles": {
    "website_development": "Showcase your property listings with photos, filters, and easy inquiry forms. Own your leads instead of depending on 99acres",
    "website_redesign": "Build a professional property portal that generates direct leads and reduces dependency on listing platforms"
  },
  "ai_context": "This is a real estate agency or property dealer. Buyers search online extensively before contacting agents. Without a website with property listings, agents depend entirely on 99acres, MagicBricks, and referrals. Key features: property listings with photos, search filters, inquiry forms, and agent profiles."
}
```

## 8-19. Remaining Templates (Condensed)

### 8. Salons / Spas / Beauty Parlors 💇
- **Checks:** Online booking, service menu with prices, portfolio/gallery, stylist profiles
- **Key opportunity:** No online appointment booking, no portfolio showcasing work
- **Pitch:** "Let clients book appointments and see your work online"

### 9. Hotels / Homestays / Resorts 🏨
- **Checks:** Room listings with photos, booking system, amenities list, location/directions, reviews
- **Key opportunity:** No direct booking (depend on OYO/Booking.com), no room photos
- **Pitch:** "Get direct bookings and save on OTA commissions"

### 10. Manufacturers / Wholesalers 🏭
- **Checks:** Product catalog, MOQ info, factory/process photos, export info, inquiry form
- **Key opportunity:** No product catalog, no way for buyers to inquire online
- **Pitch:** "Let buyers discover your products and place inquiries online"

### 11. Repair / Service Centers 🔧
- **Checks:** Service list, pricing, booking/pickup form, warranty info, brands serviced
- **Key opportunity:** No service booking, no pricing transparency
- **Pitch:** "Let customers book repairs online and see transparent pricing"

### 12. Car Dealers / Auto Service 🚗
- **Checks:** Vehicle inventory, test drive booking, service center info, EMI calculator, photos
- **Key opportunity:** No vehicle inventory online, no test drive booking
- **Pitch:** "Showcase your inventory and let buyers book test drives online"

### 13. Pharmacies / Medical Stores 💊
- **Checks:** Online ordering, medicine search, prescription upload, delivery info, offers
- **Key opportunity:** No online ordering or prescription upload
- **Pitch:** "Let customers order medicines online for delivery or pickup"

### 14. Schools / Colleges 🎓
- **Checks:** Admission form, fee structure, faculty info, campus gallery, events
- **Key opportunity:** No online admission process, no campus showcase
- **Pitch:** "Modernize your admissions and showcase your campus online"

### 15. Lawyers / CAs / Consultants ⚖️
- **Checks:** Service areas, consultant profiles, case studies, consultation booking, articles
- **Key opportunity:** No consultation booking, no expertise showcase
- **Pitch:** "Build credibility and let clients book consultations online"

### 16. Photography / Videography 📸
- **Checks:** Portfolio gallery, packages/pricing, booking form, client reviews, category showcase
- **Key opportunity:** No online portfolio (depending only on Instagram)
- **Pitch:** "Showcase your best work in a professional portfolio website"

### 17. Banks / Finance / Insurance 🏦
- **Checks:** Product listings, EMI calculator, branch locator, online application, support
- **Key opportunity:** Poor mobile experience, no loan calculator, no branch finder
- **Pitch:** "Improve customer experience with mobile-friendly tools and calculators"

### 18. General Stores / Supermarkets 🛒
- **Checks:** Product catalog, online ordering, delivery info, offers, loyalty program
- **Key opportunity:** No online ordering or delivery option
- **Pitch:** "Let customers order groceries online for home delivery"

### 19. Custom (User-Defined)
- **Checks:** General checks only (contact form, mobile usability, performance, SEO)
- **AI context:** "This is a {user_typed_industry}. Apply general business website best practices."
- **Pitch angles:** Generated dynamically by AI based on audit findings

---

## How to Add a New Industry Template

1. Add entry to `backend/prompts/industry_contexts.py`
2. Include: id, label, icon, search_variations, website_checks, opportunities, pitch_angles, ai_context
3. Add to the industry selector dropdown in `frontend/components/campaign/IndustrySelector.tsx`
4. Test with 5+ real businesses of that type
5. Verify AI analysis produces relevant findings
6. Verify WhatsApp messages are industry-appropriate
