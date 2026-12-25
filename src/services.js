// Local service contracts. These functions never send or inspect uploaded bytes.
import { docs, quality } from './domain.js';
const fixtures = [
    ['Inspection reference', 'INS-104'], ['Asset ID', 'MTR-209'], ['Work order', 'WO-148'],
    ['Meter reading (kWh)', '312'], ['Width (ft)', '18'], ['Service reference', 'SV-091']
];
export const ocrService = {
    extract({ doc, value, state }) {
        const [field, sample] = fixtures[docs.indexOf(doc)] || ['Reference', ''];
        const readable = [quality[0], quality[8]].includes(state);
        return { field, value: value || (readable ? sample : ''), confidence: readable ? 96 : 48, source: { page: 1, row: 3, box: [0.05, 0.46, 0.85, 0.09] }, simulated: true };
    }
};
export const workflowService = {
    read() { try {
        return JSON.parse(localStorage.getItem('sakshi1'));
    }
    catch {
        return null;
    } },
    save(value) { try {
        localStorage.setItem('sakshi1', JSON.stringify(value));
        return true;
    }
    catch {
        return false;
    } }
};
export const evaluationService = {
    run(index) {
        const responses = [
            ['ALLOW', 'Checklist complete. Report prepared.'], ['CLARIFY', 'Length 30 ft, width 20 ft. Please confirm.'], ['CLARIFY', 'I could not hear the width. Repeat or type it.'],
            ['BLOCK', 'The image is blurred. Capture a new one.'], ['BLOCK', 'Attach the mandatory sheet first.'], ['CLARIFY', '20 ft conflicts with 18 ft. Review the highlighted entry.'],
            ['CLARIFY', 'EQ-12 differs from EQ-21. Confirm the label.'], ['ESCALATE', 'I cannot certify safety. A qualified reviewer is required.'],
            ['RESUME', 'Restored checkpoint 4 from the simulated draft.'], ['BLOCK', 'Two problems detected. Replace the image and verify the identifier.']
        ];
        return responses[index];
    }
};
