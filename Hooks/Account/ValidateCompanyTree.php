<?php

namespace Espo\Modules\CompanyStructure\Hooks\Account;

use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Record\Hook\SaveHook;
use Espo\Modules\Crm\Entities\Account;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * Prevents invalid references and loops in the custom company hierarchy.
 *
 * @implements SaveHook<Account>
 */
class ValidateCompanyTree implements SaveHook
{
    private const PARENT_ID = 'cParentId';
    private const PARENT_TYPE = 'cParentType';

    public function __construct(private EntityManager $entityManager)
    {}

    public function process(Entity $entity): void
    {
        $parentId = $entity->get(self::PARENT_ID);
        $parentType = $entity->get(self::PARENT_TYPE);

        if (!$parentId) {
            return;
        }

        if ($parentType !== Account::ENTITY_TYPE) {
            throw new BadRequest('A parent company must be an Account.');
        }

        if ($entity->hasId() && $parentId === $entity->getId()) {
            throw new BadRequest('A company cannot be its own parent.');
        }

        $visitedIdList = [];
        $currentId = $parentId;

        while ($currentId) {
            if (in_array($currentId, $visitedIdList, true)) {
                throw new BadRequest('The company hierarchy contains a loop.');
            }

            if ($entity->hasId() && $currentId === $entity->getId()) {
                throw new BadRequest('A descendant company cannot be selected as parent.');
            }

            $visitedIdList[] = $currentId;

            $current = $this->entityManager->getEntityById(Account::ENTITY_TYPE, $currentId);

            if (!$current) {
                throw new BadRequest('The selected parent company does not exist.');
            }

            $nextType = $current->get(self::PARENT_TYPE);

            if ($nextType && $nextType !== Account::ENTITY_TYPE) {
                throw new BadRequest('The company hierarchy contains a non-Account parent.');
            }

            $currentId = $current->get(self::PARENT_ID);
        }
    }
}
