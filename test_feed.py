import urllib.request
import xml.etree.ElementTree as ET

url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
try:
    print("Fetching URL...")
    headers = {'User-Agent': 'Mozilla/5.0'}
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req) as response:
        xml_data = response.read()
    print("Fetched successfully. Length:", len(xml_data))
    
    # Save a small sample
    with open("sample.xml", "wb") as f:
        f.write(xml_data[:50000])
    print("Saved first 50KB to sample.xml")
    
    # Try parsing
    root = ET.fromstring(xml_data)
    print("Root tag:", root.tag)
    
    # Print namespaces
    # XML feeds usually use Atom namespace
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    entries = root.findall('atom:entry', ns)
    if not entries:
        # Try without namespace or generic
        entries = root.findall('.//{http://www.w3.org/2005/Atom}entry')
    print("Number of entries found:", len(entries))
    
    for entry in entries[:3]:
        title = entry.find('{http://www.w3.org/2005/Atom}title')
        updated = entry.find('{http://www.w3.org/2005/Atom}updated')
        id_elem = entry.find('{http://www.w3.org/2005/Atom}id')
        content = entry.find('{http://www.w3.org/2005/Atom}content')
        
        print("\n--- ENTRY ---")
        print("Title:", title.text if title is not None else "None")
        print("Updated:", updated.text if updated is not None else "None")
        print("ID:", id_elem.text if id_elem is not None else "None")
        print("Content sample:", content.text[:200] if content is not None and content.text else "None")
except Exception as e:
    print("Error:", e)
