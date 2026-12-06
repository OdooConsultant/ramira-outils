<?php
// Crée deux Factur-X d'essai (données fictives) avec la bibliothèque horstoeko/zugferd (celle de Truelle) :
// une correcte, une avec un total TTC faux. Usage : php tests/creer-facturx.php <chemin vers vendor/autoload.php>
require $argv[1];
use horstoeko\zugferd\ZugferdDocumentBuilder;
use horstoeko\zugferd\ZugferdProfiles;
use horstoeko\zugferd\ZugferdDocumentPdfBuilder;
function facture(float $ttc): ZugferdDocumentBuilder {
  $siren = '123456782'; $cle = (12 + 3 * ($siren % 97)) % 97;
  $d = ZugferdDocumentBuilder::createNew(ZugferdProfiles::PROFILE_EN16931)
    ->setDocumentInformation('FA-2026-0042', '380', new DateTimeImmutable('2026-12-01'), 'EUR')
    ->setDocumentSeller('Menuiserie Exemple')
    ->setDocumentSellerAddress('1 rue de l Essai', null, null, '79000', 'Niort', 'FR')
    ->setDocumentSellerLegalOrganisation($siren, '0002', 'Menuiserie Exemple')
    ->addDocumentSellerTaxRegistration('VA', sprintf('FR%02d%s', $cle, $siren))
    ->setDocumentBuyer('Client Fictif SARL')
    ->setDocumentBuyerAddress('2 avenue du Test', null, null, '17000', 'La Rochelle', 'FR')
    ->setDocumentBuyerLegalOrganisation('987654324', '0002', 'Client Fictif SARL')
    ->setDocumentSupplyChainEvent(new DateTimeImmutable('2026-12-01'));
  $d->addNewPosition('1')->setDocumentPositionProductDetails('Pose de fenetre')->setDocumentPositionNetPrice(400.0)
    ->setDocumentPositionQuantity(2, 'C62')->addDocumentPositionTax('S', 'VAT', 20.0)->setDocumentPositionLineSummation(800.0);
  $d->addNewPosition('2')->setDocumentPositionProductDetails('Deplacement')->setDocumentPositionNetPrice(50.0)
    ->setDocumentPositionQuantity(1, 'C62')->addDocumentPositionTax('S', 'VAT', 20.0)->setDocumentPositionLineSummation(50.0);
  $d->addDocumentTax('S', 'VAT', 850.0, 170.0, 20.0);
  $d->addDocumentPaymentTerm('Paiement a 30 jours.', new DateTimeImmutable('2026-12-31'));
  $d->addDocumentPaymentMeanToCreditTransfer('FR7630006000011234567890189', 'Menuiserie Exemple', paymentReference: 'FA-2026-0042');
  return $d->setDocumentSummation(grandTotalAmount: $ttc, duePayableAmount: $ttc, lineTotalAmount: 850.0, chargeTotalAmount: 0.0, allowanceTotalAmount: 0.0, taxBasisTotalAmount: 850.0, taxTotalAmount: 170.0, totalPrepaidAmount: 0.0);
}
$dir = __DIR__ . '/fichiers/';
foreach (['facturx-correcte' => 1020.0, 'facturx-total-faux' => 1030.0] as $nom => $ttc) {
  $doc = facture($ttc);
  file_put_contents($dir . $nom . '.xml', $doc->getContent());
  (new ZugferdDocumentPdfBuilder($doc, $dir . 'facture-base.pdf'))->generateDocument()->saveDocument($dir . $nom . '.pdf');
}
echo "ok\n";
