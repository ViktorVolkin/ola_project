"""Offline synthetic verification of opt-in Home storage mappings."""
import copy
import unittest
import analyzer as a
from test_pilot import fixtures


def home_doc():
    pilot_docs, _ = fixtures()
    image = pilot_docs[0]['card1']
    doc = {'_id': 'homePage', '_type': 'homePage', '_rev': 'synthetic-home',
           '_system': {'variants': [None, 1, 1.0, True]}}
    for kind, paths in a.SCHEMA_FAMILIES['homePage'].items():
        for path in paths.split():
            value = image if kind == 'image' else {k: f'{path}:{k}' for k in a.LOCALES}
            a.put(doc, path, copy.deepcopy(value))
    return doc


class HomeS3(unittest.TestCase):
    def test_explicit_manifest_and_default_isolation(self):
        self.assertEqual([s['name'] for s in a.HOME_MANIFEST], [
            'homePage.services', 'homePage.moods', 'homePage.extras'])
        self.assertEqual(len(a.MANIFEST), 5)
        doc = home_doc()
        self.assertTrue(a.exact([doc], a.transform([doc], 3)))

    def test_exact_roundtrip_idempotence_and_drafts(self):
        doc = home_doc()
        draft = copy.deepcopy(doc)
        draft['_id'] = 'drafts.homePage'
        draft['_rev'] = 'synthetic-draft'
        draft['services']['flowers']['title']['ru'] = 'draft-only'
        docs = [doc, draft]
        after = a.transform(docs, 3, a.HOME_MANIFEST)
        self.assertEqual(a.integrity(docs, after, 3, a.HOME_MANIFEST),
                         'PASS_EXACT_TYPED_ROUNDTRIP_AND_IDEMPOTENCE')
        for old, new in zip(docs, after):
            for spec in a.HOME_MANIFEST:
                items = a.get(new, spec['target'])
                self.assertEqual([i['_key'] for i in items], [e['key'] for e in spec['entries']])
                for item, entry in zip(items, spec['entries']):
                    self.assertEqual(item['id'], entry['id'])
                    self.assertEqual(item['_type'], spec['item_type'])
                    self.assertTrue(a.exact(item['value'], a.get(old, entry['fields']['value'])))
                    self.assertIs(a.get(new, entry['fields']['value']), a.MISSING)
        self.assertTrue(a.exact(docs, a.restore(after, 3, a.HOME_MANIFEST)))

    def test_retained_fields_and_optional_mobile_photo(self):
        for mode in ('present', 'absent', 'null'):
            with self.subTest(mode=mode):
                doc = home_doc()
                if mode == 'absent':
                    del doc['services']['weddingsMobile']
                if mode == 'null':
                    doc['services']['weddingsMobile'] = None
                after = a.transform([doc], 3, a.HOME_MANIFEST)[0]
                for path in ('services.weddingsMobile', 'extras.title', 'extras.description', 'hero', 'labels'):
                    self.assertTrue(a.exact(a.get(doc, path), a.get(after, path)))
                self.assertIn('PASS', a.integrity([doc], [after], 3, a.HOME_MANIFEST))

    def test_each_group_and_combined_pilot(self):
        doc = home_doc()
        pilot_docs, _ = fixtures()
        for specs in [[s] for s in a.HOME_MANIFEST] + [a.MANIFEST + a.HOME_MANIFEST]:
            with self.subTest(groups=len(specs)):
                docs = pilot_docs + [doc]
                after = a.transform(docs, 3, specs)
                self.assertIn('PASS', a.integrity(docs, after, 3, specs))
                self.assertTrue(a.exact(docs[-5:-1], after[-5:-1]))

    def test_reject_invalid_source_or_native(self):
        for fault in ('mixed', 'partial', 'unknown', 'wrong-id', 'wrong-key', 'wrong-type', 'reordered', 'missing-item'):
            with self.subTest(fault=fault):
                doc = home_doc()
                if fault == 'mixed':
                    doc['services']['items'] = []
                elif fault == 'partial':
                    del doc['services']['flowers']
                elif fault == 'unknown':
                    doc['services']['flowers']['unknown'] = 'unexpected'
                else:
                    doc = a.transform([doc], 3, a.HOME_MANIFEST)[0]
                    items = doc['services']['items']
                    if fault == 'wrong-id': items[0]['id'] = 'other'
                    if fault == 'wrong-key': items[0]['_key'] = 'other'
                    if fault == 'wrong-type': items[0]['_type'] = 'other'
                    if fault == 'reordered': items.reverse()
                    if fault == 'missing-item': items.pop()
                with self.assertRaises(a.AuditError):
                    a.transform([doc], 3, a.HOME_MANIFEST)

    def test_keyed_paths(self):
        for path, expected in [
            ('services.flowers.title.ru', 'services.items[_key=="flowers"].value.title.ru'),
            ('moods.romantic.photo.asset', 'moods.items[_key=="romantic"].value.photo.asset'),
            ('extras.chocolates.alt.sr', 'extras.items[_key=="chocolates"].value.alt.sr'),
            ('extras.title.en', 'extras.title.en'),
            ('services.weddingsMobile', 'services.weddingsMobile'),
        ]:
            self.assertEqual(a.mapped_path('homePage', path, a.HOME_MANIFEST), expected)


if __name__ == '__main__':
    unittest.main()
