import { recommendPackage, safeReturnPath } from './recharge';

test('recommends the smallest token quantity covering the server shortfall', () => {
    const packs = [{ tokenAmount: 100 }, { tokenAmount: 10 }, { tokenAmount: 50 }];
    expect(recommendPackage(packs, 11).tokenAmount).toBe(50);
    expect(recommendPackage(packs, 100).tokenAmount).toBe(100);
    expect(recommendPackage(packs, 101)).toBeNull();
    expect(packs[0].tokenAmount).toBe(100);
});
test.each(['https://example.com', '//example.com', '/pricing', '/uploading'])('rejects unsafe or unsupported upload return paths: %s', path => {
    expect(safeReturnPath(path)).toBe('/upload');
});
test('retains a local folder upload return path', () => {
    expect(safeReturnPath('/folder-upload?workspaceId=abc')).toBe('/folder-upload?workspaceId=abc');
});
