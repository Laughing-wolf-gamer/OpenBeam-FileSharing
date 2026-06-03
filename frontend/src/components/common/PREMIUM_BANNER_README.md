# Premium Features Banner Components

A complete set of reusable components for displaying premium features and upsell messaging in OpenBeam.

## Components

### 1. **PremiumFeaturesBanner** (Full Featured)
The main banner component - displays all premium features with rich visuals and calls-to-action.

#### Features:
- Animated entrance (optional)
- Multiple design variants (default, premium, dark)
- Responsive grid layout (1 col on mobile, 3 cols on desktop)
- Gradient backgrounds with decorative elements
- Integrated call-to-action button

#### Props:
- `onUpgradeClick` (function, required) - Callback when upgrade button is clicked
- `variant` (string) - Design variant: 'default' | 'premium' | 'dark' (default: 'default')
- `animated` (boolean) - Enable/disable entrance animation (default: true)
- `className` (string) - Additional CSS classes

#### Usage:

```jsx
import { PremiumFeaturesBanner } from '@/components/common/PremiumFeaturesBanner';

function HomePage() {
  const handleUpgrade = () => {
    // Navigate to pricing page
    navigate('/pricing');
  };

  return (
    <div className="my-section">
      <PremiumFeaturesBanner
        onUpgradeClick={handleUpgrade}
        variant="default"
        animated={true}
      />
    </div>
  );
}
```

#### Placement Ideas:
- Homepage hero section
- Dashboard landing area
- After onboarding flow
- Feature discovery section

---

### 2. **PremiumFeaturesCompact** (Inline/Blocking)
Compact inline banner for when users try to access premium features.

#### Features:
- Shows specific feature information
- Inline layout with icon and description
- Blocks premium feature access
- Responsive on mobile

#### Props:
- `onUpgradeClick` (function, required) - Callback when upgrade button is clicked
- `feature` (string) - Feature key: 'workspace' | 'replace' | 'lifecycle'
- `className` (string) - Additional CSS classes

#### Usage:

```jsx
import { PremiumFeaturesCompact } from '@/components/common/PremiumFeaturesBanner';
import { hasSubscriptionFeature, SUBSCRIPTION_FEATURES } from '@/utils/subscriptionEntitlements';

function CreateWorkspaceButton() {
  const user = useSelector(state => state.user);
  const hasWorkspaceAccess = hasSubscriptionFeature(user, SUBSCRIPTION_FEATURES.WORKSPACE_CREATE);

  if (!hasWorkspaceAccess) {
    return (
      <PremiumFeaturesCompact
        feature="workspace"
        onUpgradeClick={() => showUpgradeModal()}
      />
    );
  }

  return <button>Create Workspace</button>;
}
```

#### Placement Ideas:
- In modal dialogs when premium feature is accessed
- Inline messages in feature sections
- Conditional rendering where premium checks fail

---

### 3. **PremiumBadge** (Inline Badge)
Small badge to indicate premium features on lists or feature items.

#### Features:
- Three size options: sm, md, lg
- Gradient background
- Icon with text
- Dark mode support

#### Props:
- `size` (string) - Badge size: 'sm' | 'md' | 'lg' (default: 'md')
- `className` (string) - Additional CSS classes

#### Usage:

```jsx
import { PremiumBadge } from '@/components/common/PremiumFeaturesBanner';

function FeatureListItem({ feature }) {
  const isPremium = feature.key === SUBSCRIPTION_FEATURES.WORKSPACE_CREATE;

  return (
    <div className="flex items-center justify-between p-4">
      <span>{feature.name}</span>
      {isPremium && <PremiumBadge size="sm" />}
    </div>
  );
}
```

#### Placement Ideas:
- Next to feature names in pricing tables
- On feature cards or tiles
- In feature list items
- In dropdown menus showing premium items

---

## Integration Examples

### Example 1: Homepage with Full Banner

```jsx
import { useNavigate } from 'react-router-dom';
import { PremiumFeaturesBanner } from '@/components/common/PremiumFeaturesBanner';

function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="space-y-12">
      {/* Hero section */}
      <HeroSection />

      {/* Premium features section */}
      <section className="py-16">
        <PremiumFeaturesBanner
          onUpgradeClick={() => navigate('/pricing')}
          variant="premium"
          animated={true}
        />
      </section>

      {/* More content */}
    </div>
  );
}
```

### Example 2: Protected Feature with Inline Banner

```jsx
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { PremiumFeaturesCompact } from '@/components/common/PremiumFeaturesBanner';
import { hasSubscriptionFeature, SUBSCRIPTION_FEATURES } from '@/utils/subscriptionEntitlements';

function WorkspacePage() {
  const user = useSelector(state => state.user);
  const navigate = useNavigate();
  const canCreateWorkspace = hasSubscriptionFeature(user, SUBSCRIPTION_FEATURES.WORKSPACE_CREATE);

  return (
    <div>
      <h1>Workspaces</h1>

      {!canCreateWorkspace && (
        <PremiumFeaturesCompact
          feature="workspace"
          onUpgradeClick={() => navigate('/pricing')}
          className="mb-6"
        />
      )}

      {canCreateWorkspace && (
        <button>Create New Workspace</button>
      )}

      {/* Rest of content */}
    </div>
  );
}
```

### Example 3: Feature List with Badges

```jsx
import { PremiumBadge } from '@/components/common/PremiumFeaturesBanner';
import { SUBSCRIPTION_FEATURES } from '@/utils/subscriptionEntitlements';

function FeatureComparison() {
  const features = [
    { name: 'Basic Upload', free: true },
    { name: 'Create Workspaces', free: false, key: SUBSCRIPTION_FEATURES.WORKSPACE_CREATE },
    { name: 'File Replace', free: false, key: SUBSCRIPTION_FEATURES.FILE_REPLACE_KEEP_LINK },
  ];

  return (
    <div className="space-y-2">
      {features.map(feature => (
        <div key={feature.name} className="flex items-center justify-between p-3">
          <span>{feature.name}</span>
          {!feature.free && <PremiumBadge size="sm" />}
        </div>
      ))}
    </div>
  );
}
```

---

## Styling & Customization

### Variants

#### Default
- Purple and blue gradient
- Light background with subtle decorative elements
- Best for general feature promotion

#### Premium
- Gold and amber gradient
- Warm, exclusive feel
- Use for special promotions or limited offers

#### Dark
- Slate gradient
- High contrast, sleek appearance
- Use on light backgrounds or for emphasis

### Customization via Props

```jsx
// With custom styles
<PremiumFeaturesBanner
  onUpgradeClick={handleUpgrade}
  className="my-custom-class border-2 border-purple-500"
/>

// Disable animation
<PremiumFeaturesBanner
  onUpgradeClick={handleUpgrade}
  animated={false}
/>
```

### Custom CSS

Add custom styles to your CSS file:

```css
.custom-premium-banner {
  /* Your custom styles */
}
```

Then apply:

```jsx
<PremiumFeaturesBanner
  onUpgradeClick={handleUpgrade}
  className="custom-premium-banner"
/>
```

---

## Features List

The components showcase these premium features:

1. **Workspace Creation** - Create multiple workspaces to organize files
2. **File Replace** - Replace files while maintaining the same shareable link
3. **Advanced Lifecycle** - Set custom expiration and advanced file management

These map to the entitlements in `subscriptionEntitlements.js`:
- `WORKSPACE_CREATE`
- `FILE_REPLACE_KEEP_LINK`
- `FILE_LIFECYCLE_ADVANCED`

---

## Responsive Behavior

### Mobile (< 640px)
- Banner adapts to single column layout
- Button stacks below text on smaller screens
- Features display in single column
- Touch-friendly button sizing

### Tablet (640px - 1024px)
- Features show in 2-3 columns
- Flexible layout adjustment
- Button remains accessible

### Desktop (> 1024px)
- Full 3-column grid for features
- Side-by-side layout for CTA section
- Maximum visual impact

---

## Dark Mode

All components fully support dark mode via Tailwind's `dark:` prefix:
- Background colors adapt
- Text contrast is maintained
- Gradients adjust for visibility
- Icons remain clear in both modes

---

## Animation

The main banner uses Framer Motion for smooth entrance animations:
- Staggered child element animations
- Triggered on scroll (Intersection Observer)
- Can be disabled with `animated={false}`

---

## Accessibility

Components include:
- Semantic HTML structure
- Proper ARIA labels where needed
- Keyboard navigable buttons
- Sufficient color contrast (WCAG AA)
- Touch-friendly button sizing (min 44x44px)

---

## Demo

To see all components in action, navigate to or render the `PremiumFeaturesDemo` component:

```jsx
import PremiumFeaturesDemo from '@/components/common/PremiumFeaturesDemo';

// In your routing
<Route path="/demo/premium" element={<PremiumFeaturesDemo />} />
```

---

## Migration Notes

If you're replacing older premium messaging:
1. Remove old premium banner/modal code
2. Import new components
3. Update callback handlers to match your routing/state management
4. Test responsive behavior on mobile devices
5. Verify dark mode appearance

---

## Support & Customization

For questions or custom variations, refer to:
- `PremiumFeaturesBanner.js` - Main component code
- `PremiumFeaturesDemo.js` - Live examples
- `subscriptionEntitlements.js` - Feature definitions
- Tailwind config - Color and styling configuration
