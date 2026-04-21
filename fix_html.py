"""Fix city_chaos_v2.html by replacing backslash-exclamation with just exclamation."""
import os

path = '/sessions/quirky-vigilant-bell/mnt/outputs/city_chaos_v2.html'

data = open(path, 'rb').read()

# Count backslash-bang pairs
bs = ord('\\')
bang = ord('!')
count = sum(1 for i in range(len(data)-1) if data[i] == bs and data[i+1] == bang)
print(f"Before: {count} backslash-bang pairs")

# Replace \! with !
fixed = bytearray()
i = 0
while i < len(data):
    if i < len(data)-1 and data[i] == bs and data[i+1] == bang:
        fixed.append(bang)
        i += 2
    else:
        fixed.append(data[i])
        i += 1

open(path, 'wb').write(bytes(fixed))

# Verify
data2 = open(path, 'rb').read()
count2 = sum(1 for i in range(len(data2)-1) if data2[i] == bs and data2[i+1] == bang)
print(f"After: {count2} backslash-bang pairs")
print(f"File size: {len(data2)} bytes")

# Show sample
idx = data2.find(b'justPressed')
print("justPressed:", data2[idx:idx+100])

# Count double-bang which should now be there
bb = data2.count(b'!!')
print(f"Double-bang (!!) count: {bb}")
