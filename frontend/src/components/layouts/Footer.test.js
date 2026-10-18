import { render } from '@testing-library/react';
import Footer from './Footer';
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
jest.mock('../../contexts/DataContext', () => ({ useData: () => ({ Setting: { seo: { siteTitle: 'OpenBeam' } }, subscribeToNewsletter: jest.fn() }) }));
jest.mock('../../config', () => ({ openSocial: jest.fn() }));
jest.mock('../common/NewsletterSignup', () => () => null);

test('footer branding does not introduce a second page H1', () => {
    const { container } = render(<><main><h1>Homepage heading</h1></main><Footer /></>);
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(container.querySelector('footer h1')).toBeNull();
});
