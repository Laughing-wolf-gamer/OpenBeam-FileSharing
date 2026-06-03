# Premium Features Banner - Quick Start Guide

## Files Created

### 1. **PremiumFeaturesBanner.js** (Main Component)
Location: `frontend/src/components/common/PremiumFeaturesBanner.js`

Contains 3 main exports:
- `PremiumFeaturesBanner` - Full featured promotional banner
- `PremiumFeaturesCompact` - Inline/blocking banner for feature access
- `PremiumBadge` - Small badge indicator

### 2. **PremiumFeaturesDemo.js** (Showcase)
Location: `frontend/src/components/common/PremiumFeaturesDemo.js`

Live demo of all component variants and features. Add to your router to view:
```jsx
<Route path="/demo/premium" element={<PremiumFeaturesDemo />} />
```

### 3. **PREMIUM_BANNER_README.md** (Full Documentation)
Location: `frontend/src/components/common/PREMIUM_BANNER_README.md`

Complete reference including:
- Props documentation
- Usage examples
- Styling & customization
- Integration patterns
- Accessibility notes

### 4. **PREMIUM_INTEGRATION_EXAMPLES.js** (Real-World Examples)
Location: `frontend/src/components/common/PREMIUM_INTEGRATION_EXAMPLES.js`

Copy-paste ready examples for:
- Dashboard with banner
- Workspace protection
- File upload features
- Pricing page
- Settings page
- Feature upsell modal

---

## Quick Implementation (5 minutes)

### Step 1: Import the component
```jsx
import { PremiumFeaturesBanner } from '@/components/common/PremiumFeaturesBanner';
```

### Step 2: Add to your page
```jsx
<PremiumFeaturesBanner
  onUpgradeClick={() => navigate('/pricing')}
  variant="default"
/>
```

### Step 3: Customize the callback
```jsx
const handleUpgrade = () => {
  // Navigate to pricing
  navigate('/pricing');
  
  // Or show modal
  // dispatch(openUpgradeModal());
  
  // Or track analytics
  // analytics.track('upgrade_clicked', { source: 'banner' });
};
```

---

## Component Variants

### PremiumFeaturesBanner
```jsx
<PremiumFeaturesBanner
  onUpgradeClick={handler}    // Required
  variant="default"           // 'default' | 'premium' | 'dark'
  animated={true}             // Enable entrance animation
  className="custom-class"    // Additional styles
/>
```

### PremiumFeaturesCompact
```jsx
<PremiumFeaturesCompact
  feature="workspace"         // 'workspace' | 'replace' | 'lifecycle'
  onUpgradeClick={handler}    // Required
  className="custom-class"    // Additional styles
/>
```

### PremiumBadge
```jsx
<PremiumBadge
  size="md"                   // 'sm' | 'md' | 'lg'
  className="custom-class"    // Additional styles
/>
```

---

## Best Practices

✅ **DO:**
- Show PremiumFeaturesBanner on homepages/dashboards
- Use PremiumFeaturesCompact when users hit premium feature limits
- Place PremiumBadge next to premium features in lists
- Set animated={false} for mobile optimization if needed
- Handle onUpgradeClick with proper navigation

❌ **DON'T:**
- Show banner to users who already have premium
- Stack multiple banners on one page
- Use in places where users expect to see premium always available
- Ignore responsive behavior on mobile
- Forget to implement the onUpgradeClick callback

---

## Integration Checklist

- [ ] Import component from `components/common/PremiumFeaturesBanner`
- [ ] Wrap in conditions checking `hasSubscriptionFeature()`
- [ ] Implement onUpgradeClick callback
- [ ] Test on mobile/tablet sizes
- [ ] Test dark mode appearance
- [ ] Link to pricing page or upgrade modal
- [ ] Track analytics if needed
- [ ] Test with premium and non-premium users

---

## Styling Customization

### Change colors
Edit `PremiumFeaturesBanner.js` bannerStyles object:
```jsx
const bannerStyles = {
  default: 'bg-gradient-to-r from-purple-50 to-blue-50...'
  // Modify these gradient classes
};
```

### Change animations
Edit the variant objects:
```jsx
const containerVariants = {
  // Modify animation properties
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, ... }
};
```

### Add custom CSS
```jsx
<PremiumFeaturesBanner
  className="!bg-red-50 border-red-300"
/>
```

---

## Premium Features

The banners display these features:
1. **Create Workspaces** - Multiple workspace support
2. **File Replace** - Replace files, keep same link
3. **Advanced Lifecycle** - Custom expiration & management

Add more features by editing the `features` array in `PremiumFeaturesBanner.js`.

---

## Integration with Redux

```jsx
// Get user subscription status
const user = useSelector(state => state.user);
const isPremium = user?.hasActiveSubscription;

// Or check specific feature
import { hasSubscriptionFeature, SUBSCRIPTION_FEATURES } from '@/utils/subscriptionEntitlements';
const canCreateWorkspace = hasSubscriptionFeature(
  user, 
  SUBSCRIPTION_FEATURES.WORKSPACE_CREATE
);
```

---

## Analytics

Track banner interactions:
```jsx
const handleUpgradeClick = () => {
  // Track event
  analytics.track('premium_banner_clicked', {
    variant: 'default',
    page: 'dashboard'
  });
  
  navigate('/pricing');
};
```

---

## Troubleshooting

**Banner not showing?**
- Check if user is premium (should only show to non-premium)
- Check CSS dark mode classes are applied
- Verify onUpgradeClick handler is provided

**Animations not working?**
- Ensure Framer Motion is installed
- Check if animated={true} is set
- Verify whileInView on viewport is visible

**Styling issues?**
- Check Tailwind CSS is properly configured
- Verify dark mode settings in tailwind.config.js
- Try removing custom className to test base styles

---

## Next Steps

1. **View the demo**: Navigate to `/demo/premium` (add route if needed)
2. **Copy an example**: Use PREMIUM_INTEGRATION_EXAMPLES.js as template
3. **Customize**: Adjust colors, features, and messaging as needed
4. **Deploy**: Test in production with real payment flow
5. **Monitor**: Track upgrade conversions and banner effectiveness

---

## Support

For questions or modifications:
1. Check PREMIUM_BANNER_README.md for detailed docs
2. Review PREMIUM_INTEGRATION_EXAMPLES.js for usage patterns
3. View PremiumFeaturesDemo.js for live examples
4. Examine PremiumFeaturesBanner.js source code

---

## File Locations Summary

```
frontend/src/components/common/
├── PremiumFeaturesBanner.js              (Main component)
├── PremiumFeaturesDemo.js                (Demo/showcase)
├── PREMIUM_BANNER_README.md              (Full documentation)
├── PREMIUM_INTEGRATION_EXAMPLES.js       (Real-world examples)
└── QUICK_START.md                        (This file)
```

---

Happy upgrading! 🚀
