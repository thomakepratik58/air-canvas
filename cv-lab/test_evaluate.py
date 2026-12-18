from evaluate import classify, fixtures, jitter


def test_shapes():
    for label, mask in fixtures():
        assert classify(mask) == label


def test_noise():
    raw, filtered = jitter()
    assert filtered < raw
