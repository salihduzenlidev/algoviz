# AlgoViz Pro — İnteraktif Algoritma Laboratuvarı

An interactive, zero-dependency algorithm laboratory built with vanilla JavaScript; visualizes A*, Dijkstra, BFS/DFS pathfinding, DFS maze generation, and real-time sorting benchmarks (Quick, Merge, Heap Sort) to demonstrate core data structures and asynchronous optimization skills.

Harici kütüphane kullanmadan saf JavaScript ile geliştirdiğim bu interaktif simülasyon aracı; yol bulma ve sıralama algoritmalarının çalışma mantığını, zaman/bellek karmaşıklıklarını ve adım maliyetlerini gerçek zamanlı görselleştirerek veri yapıları ve algoritma optimizasyonu yetkinliğimi somutlaştırmak amacıyla tasarlandı.

🔗 **Canlı Demo:** [https://salihduzenlidev.github.io/algoviz/](https://salihduzenlidev.github.io/algoviz/)

---

## Öne Çıkan Özellikler

* **Yol Bulma (Pathfinding) & Labirent Üretimi:**
  * **A* (A-Star)**, **Dijkstra**, **BFS** ve **DFS** algoritmalarının düğüm tarama ve rota oluşturma animasyonları.
  * **Recursive Backtracker (DFS)** algoritması ile tek tıkla otomatik labirent üretimi.
  * Sürüklenebilir başlangıç/hedef noktaları, dinamik engeller ve ağırlıklı zemin (5x maliyet) simülasyonu.
* **Sıralama (Sorting) & Karşılaştırmalı Yarış Modu:**
  * **Quick Sort**, **Merge Sort**, **Heap Sort**, **Insertion Sort**, **Selection Sort** ve **Bubble Sort** görselleştirmeleri.
  * **Yarış Modu (Benchmark):** İki farklı algoritmayı aynı karışık dizi üzerinde eş zamanlı yarıştırarak `O(n log n)` ile `O(n²)` arasındaki performans farkını canlı ölçme.
* **Mühendislik Detayları:**
  * **Web Audio API** ile harici ses dosyası kullanmadan çubuk değerine duyarlı gerçek zamanlı ses sentezi.
  * `AbortController` tabanlı anlık işlem durdurma ve kesintisiz sekme geçişi.
  * Her algoritma için canlı zaman karmaşıklığı (`Time`), bellek kullanımı (`Space`) ve kararlılık (`Stability`) bilgi kartları.

## Teknolojiler

* **Frontend:** HTML5, CSS3 (Grid, Flexbox, Keyframe Animations), Vanilla JavaScript (ES6+)
* **API & Yapılar:** Web Audio API, AbortController, Priority Queue mantığı, Recursive Backtracking

## Geliştirici

**Salih Düzenli** — [GitHub](https://github.com/salihduzenlidev)
