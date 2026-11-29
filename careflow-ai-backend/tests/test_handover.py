def test_handover_receipt_and_logout(client, admin, nurse):
    user = client.get('/api/auth/me', headers=nurse).json()
    patient = client.get('/api/patients', headers=admin).json()[0]
    payload = dict(patientId=patient['id'], ownerId=user['id'], task='Review handover notes',
                   dueAt='2026-11-28T10:00:00+05:30')
    created = client.post('/api/handovers', headers=admin, json=payload)
    assert created.status_code == 201, created.text
    task = created.json()
    assert task['dueAt'] == '2026-11-28T04:30:00Z'
    assert task['acknowledgedAt'] is None
    route = f"/api/handovers/{task['id']}/acknowledge"
    assert client.patch(route, headers=admin).status_code == 403
    ack = client.patch(route, headers=nurse).json()['acknowledgedAt']
    assert ack and client.patch(route, headers=nurse).json()['acknowledgedAt'] == ack
    assert client.get('/api/handovers', headers=admin).json()[0]['acknowledgedAt'] == ack
    assert client.delete('/api/patients/' + patient['id'], headers=admin).status_code == 409
    assert client.post('/api/auth/logout', headers=nurse).status_code == 200
    assert client.get('/api/handovers', headers=nurse).status_code == 401


def test_workspace_and_stale_patient_edit(client, admin, nurse):
    assert client.get('/api/workspace').status_code == 401
    snapshot = client.get('/api/workspace', headers=admin).json()
    patient = snapshot['patients'][0]
    path = '/api/patients/' + patient['id']
    changed = {**patient, 'address': 'Updated address'}
    assert client.put(path, json=changed, headers=admin).status_code == 200
    assert client.put(path, json=patient, headers=nurse).status_code == 409
    current = client.get(path, headers=nurse).json()
    current['assignedDoctorId'] = None if current['assignedDoctorId'] else 'D1'
    assert client.put(path, json=current, headers=nurse).status_code == 403
