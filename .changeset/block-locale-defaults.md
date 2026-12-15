---
'@getvitops/emdash': patch
---

**Block text fields no longer pre-fill English.** Nine fields saved an English default into every new block, so a French site's editor got "Send" or "Read more" and the site locale's word never appeared. They now start empty, and an empty field renders the locale's word (`ui(locale, …)`); each field's label names the default, e.g. "Button text (default: Send)". Blocks already saved keep the text they stored.

| Block                 | Field                       | Was pre-filled with                 |
| --------------------- | --------------------------- | ----------------------------------- |
| `vitops_copyButton`   | `label`                     | Copy                                |
| `vitops_carousel`     | `label`                     | Carousel                            |
| `vitops_gallery`      | `label`                     | Gallery                             |
| `vitops_cards` (card) | `linkLabel`                 | Read more                           |
| `vitops_hero` (card)  | `linkLabel`                 | Learn more                          |
| `vitops_logos`        | `label`                     | Partners                            |
| `vitops_form`         | `submitLabel`               | Send                                |
| `vitops_form`         | `successMessage`            | Thanks. Your message has been sent. |
| `vitops_reviews`      | `label`                     | Customer reviews                    |
| `vitops_imageCompare` | `beforeLabel`, `afterLabel` | Before, After                       |

**Fixed:** a cleared Copy button label rendered an empty button, and a cleared image-compare label an empty switch, because their fallback applied only to a missing value, not an empty one.
