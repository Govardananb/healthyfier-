# Design System Strategy: The Vitality Gallery

## 1. Overview & Creative North Star
The visual direction for this design system is defined by the **"Vitality Gallery"**—a concept that treats health data and nutrition tracking not as a chore, but as a curated editorial experience. 

Moving beyond the "standard app" aesthetic, we utilize **Soft Minimalism** to create an environment that feels breathable, expensive, and intentional. We break the traditional rigid grid through **intentional asymmetry**—for example, using oversized display type for daily progress metrics alongside compact, sophisticated data labels. The goal is a layout that feels like a premium digital magazine: airy, high-contrast, and deeply human.

---

## 2. Colors & Tonal Architecture
The palette is rooted in a crisp, high-end white base, punctuated by a signature Emerald Green. 

### The "No-Line" Rule
To maintain a modern, premium feel, **1px solid borders are strictly prohibited** for sectioning content. Boundaries must be defined through:
*   **Tonal Shifts:** Placing a `surface_container_low` card against a `surface` background.
*   **Negative Space:** Using the Spacing Scale to let white space act as a structural divider.

### Surface Hierarchy & Nesting
We treat the UI as a series of physical layers. Use the `surface_container` tiers to create "nested" importance:
1.  **Base Layer:** `surface` (#f8faf9) – The canvas for the entire app.
2.  **Sectioning Layer:** `surface_container_low` (#f2f4f3) – Large background areas to group content.
3.  **Interaction Layer:** `surface_container_lowest` (#ffffff) – Used for primary cards or input fields to make them "pop" against the base.

### The "Glass & Gradient" Rule
While the foundation is flat, we introduce "soul" through:
*   **Signature Textures:** Use a subtle linear gradient from `primary` (#00694c) to `primary_container` (#008560) for main Action Buttons to give them a soft, tactile presence.
*   **Glassmorphism:** The bottom navigation bar and floating headers must use a semi-transparent `surface` with a 20px backdrop-blur. This ensures the UI feels integrated and high-end, allowing content to bleed softly behind the navigation.

---

### 3. Typography
We use **Plus Jakarta Sans** across all touchpoints. Its modern, slightly rounded geometry provides a friendly yet authoritative tone.

*   **Display & Headline:** Use `display-lg` for "Hero Metrics" (e.g., daily calorie totals). This creates an editorial focal point.
*   **Title:** `title-lg` should be used for section headers, paired with generous top-padding to let the "Gallery" breathe.
*   **Body:** `body-lg` (16px) is our standard for readability. It must never be crowded; line height is your best friend.
*   **Labels:** `label-md` is reserved for macro-nutrient data (Protein, Carbs, Fats) to provide a technical, precise contrast to the friendly headlines.

---

## 4. Elevation & Depth
In the absence of traditional shadows, depth is achieved through **Tonal Layering**.

*   **The Layering Principle:** Stack `surface_container_lowest` cards on top of `surface_container_low` backgrounds. This creates a natural "lift" that mimics fine paper.
*   **Ambient Shadows:** If a floating element (like a FAB) requires a shadow, it must be an "Ambient Shadow": 15% opacity of `on_surface` with a 30px blur and 10px Y-offset. It should feel like a soft glow, not a hard drop-shadow.
*   **The "Ghost Border" Fallback:** If accessibility requires a container edge, use a "Ghost Border": `outline_variant` (#bccac1) at **15% opacity**. This provides a hint of structure without cluttering the visual field.

---

## 5. Components

### Buttons
*   **Primary:** Pill-shaped (`rounded-full`), using the `primary` gradient. Text is `on_primary`.
*   **Secondary:** `surface_container_high` background with `primary` text. No border.
*   **Tertiary:** No background. `primary` text with an icon, used for "See All" or "View Details."

### Macro Pills (Chips)
To visualize nutrition, use soft-tonal pills:
*   **Carbs:** `secondary_container` background with `on_secondary_container` text.
*   **Protein:** `primary_container` background with `on_primary_container` text.
*   **Fats:** `tertiary_container` background with `on_tertiary_container` text.
*   *Note:* Use `rounded-md` for these chips to differentiate them from the `rounded-full` Action Buttons.

### Cards & Lists
*   **The Divider Ban:** Never use 1px lines to separate list items. Use 16px of vertical white space or alternate subtle background shifts (`surface` to `surface_container_low`).
*   **Interaction:** Cards should utilize `rounded-xl` (1.5rem) to feel soft and approachable.

### Input Fields
*   **Style:** `surface_container_lowest` background with a `ghost border` (15% opacity `outline_variant`). 
*   **Focus State:** The border transitions to 100% `primary` opacity, but remains only 1.5px thick.

---

## 6. Do’s and Don’ts

### Do
*   **Do** use asymmetrical padding (e.g., more padding on the left than the right) for headline elements to create an editorial look.
*   **Do** leverage the `surface_bright` token for backgrounds of screens that require high energy, like the "Scan" or "Success" screens.
*   **Do** use `rounded-full` for all interactive elements to maintain the "friendly" brand pillar.

### Don't
*   **Don't** use pure black (#000000). Always use `on_surface` (#191c1c) for text to keep the contrast sophisticated.
*   **Don't** use "default" system icons. Use custom, thin-stroke (1.5px) icons that match the `plusJakartaSans` weight.
*   **Don't** crowd the Bottom Navigation. Keep the labels small (`label-sm`) and ensure the `surface_tint` is applied only to the active icon.